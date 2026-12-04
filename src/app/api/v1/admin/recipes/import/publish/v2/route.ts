import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { ZodError } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import {
  adminPublishRecipeV2Schema,
  type AdminPublishRecipeV2Input,
  type RecipeImportArtifactV2,
} from "@/lib/schemas/recipe-import";
import {
  claimRecipeImportArtifactV2,
  consumeRecipeImportArtifactV2,
  loadRecipeImportArtifactV2,
  releaseRecipeImportClaimV2,
} from "@/lib/services/recipe-import-artifact";
import { deriveRecipeImportNutrition } from "@/lib/services/recipe-import-nutrition";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";
import { recordAuditLog } from "@/lib/services/auditLog";
import {
  apiError,
  createdResponse,
  handleApiError,
  successResponse,
  zodErrorToDetails,
} from "@/lib/utils/api-response";
import { withApiLogging } from "@/lib/utils/logger";

export const runtime = "nodejs";

const MAX_SERIALIZATION_RETRIES = 3;

function prismaErrorCode(error: unknown): string | null {
  return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : null;
}

function nutritionInput(input: AdminPublishRecipeV2Input, artifact: RecipeImportArtifactV2) {
  const totalServings = input.recipe.totalServings ?? artifact.recipe.totalServings;
  const cookedWeightGrams = input.recipe.cookedWeightGrams ?? artifact.recipe.cookedWeightGrams;

  return deriveRecipeImportNutrition({
    totalServings,
    cookedWeightGrams,
    wholeRecipe: input.nutrition.wholeRecipe,
    confidence: input.nutrition.confidence,
    assumptions: artifact.nutritionEstimate.assumptions,
  });
}

async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const body = await request.json().catch(() => null);
    if (body === null) return apiError.importer("INVALID_INPUT", "Body request harus berupa JSON yang valid.");

    let input: AdminPublishRecipeV2Input;
    try {
      input = adminPublishRecipeV2Schema.parse(body);
    } catch (error) {
      if (error instanceof ZodError) {
        return apiError.importer("INVALID_INPUT", "Payload publish tidak valid.", zodErrorToDetails(error));
      }
      throw error;
    }

    const existing = await prisma.recipe.findUnique({
      where: { importArtifactId: input.previewId },
    });
    if (existing) return successResponse(existing);

    const artifact = await loadRecipeImportArtifactV2(input.previewId, guard.admin.userId);
    const nutrition = nutritionInput(input, artifact);
    const leaseToken = await claimRecipeImportArtifactV2(
      input.previewId,
      guard.admin.userId,
      artifact.artifactVersion,
    );

    let published: Awaited<ReturnType<typeof prisma.recipe.create>> | null = null;
    try {
      for (let attempt = 0; attempt < MAX_SERIALIZATION_RETRIES; attempt += 1) {
        try {
          published = await prisma.$transaction(
            async (tx) => {
              const current = await tx.recipe.findUnique({
                where: { importArtifactId: input.previewId },
              });
              if (current) return current;

              const created = await tx.recipe.create({
                data: {
                  userId: null,
                  importArtifactId: artifact.previewId,
                  name: input.recipe.name,
                  photoUrl: input.recipe.photoUrl ?? null,
                  description: input.recipe.description ?? null,
                  sourceTitle: artifact.sourceTitle,
                  sourceInstructions: artifact.sourceInstructions,
                  sourceRawText: artifact.sourceRawText,
                  sourceSiteName: artifact.sourceSiteName,
                  sourceUrl: artifact.sourceUrl,
                  sourceServingsText: artifact.sourceServingsText,
                  sourceFetchedAt: artifact.sourceFetchedAt ? new Date(artifact.sourceFetchedAt) : null,
                  sourceContentHash: artifact.sourceContentHash,
                  sourceSnapshotStatus: "ORIGINAL",
                  nutritionIsEstimated: true,
                  nutritionSource: "AI_ESTIMATED",
                  nutritionConfidence: nutrition.confidence,
                  nutritionNote: input.nutrition.note ?? null,
                  totalServings: nutrition.totalServings,
                  cookedWeightGrams: nutrition.cookedWeightGrams,
                  caloriesPerServe: nutrition.perServing.calories,
                  proteinPerServe: nutrition.perServing.protein,
                  carbsPerServe: nutrition.perServing.carbs,
                  fatPerServe: nutrition.perServing.fat,
                  fiberPerServe: nutrition.perServing.fiber,
                  sugarPerServe: nutrition.perServing.sugar,
                  sodiumPerServe: nutrition.perServing.sodium,
                  caloriesPer100g: nutrition.per100g.calories,
                  proteinPer100g: nutrition.per100g.protein,
                  carbsPer100g: nutrition.per100g.carbs,
                  fatPer100g: nutrition.per100g.fat,
                  fiberPer100g: nutrition.per100g.fiber,
                  sugarPer100g: nutrition.per100g.sugar,
                  sodiumPer100g: nutrition.per100g.sodium,
                },
              });

              await tx.recipeIngredient.createMany({
                data: artifact.ingredients.map((ingredient) => ({
                  recipeId: created.id,
                  foodId: null,
                  weightGrams: null,
                  position: ingredient.sourceIndex,
                  sourceText: ingredient.sourceText,
                  normalizedName: ingredient.normalizedName,
                  quantityText: ingredient.quantityText,
                  weightIsEstimated: false,
                })),
              });

              return created;
            },
            {
              isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
              maxWait: 5_000,
              timeout: 15_000,
            },
          );
          break;
        } catch (error) {
          if (prismaErrorCode(error) === "P2034" && attempt < MAX_SERIALIZATION_RETRIES - 1) continue;
          if (prismaErrorCode(error) === "P2002") {
            published = await prisma.recipe.findUnique({
              where: { importArtifactId: input.previewId },
            });
            if (published) break;
          }
          throw error;
        }
      }
    } finally {
      await releaseRecipeImportClaimV2(input.previewId, leaseToken);
    }

    if (!published) throw new RecipeImportError("IMPORT_UNAVAILABLE", "Recipe tidak berhasil diterbitkan.");

    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "IMPORT",
      entityType: "Recipe",
      entityId: published.id,
      diff: { nutritionSource: "AI_ESTIMATED", sourceOnlyIngredients: true },
    });

    try {
      await consumeRecipeImportArtifactV2(input.previewId, guard.admin.userId);
    } catch {
      console.warn("[recipe-import-v2] artifact consume deferred after committed publish");
    }

    return createdResponse(published);
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
