import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { ZodError } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import {
  adminPublishRecipeSchema,
  type RecipeImportArtifact,
  type AdminPublishRecipeInput,
} from "@/lib/schemas/recipe-import";
import {
  claimRecipeImportArtifact,
  consumeRecipeImportArtifact,
  loadRecipeImportArtifact,
  releaseRecipeImportClaim,
} from "@/lib/services/recipe-import-artifact";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";
import { calculateRecipeNutrition, type RecipeIngredientCalcInput } from "@/lib/services/nutrition";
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

function alignFinalIngredients(
  input: AdminPublishRecipeInput,
  artifactIngredients: RecipeImportArtifact["ingredients"],
) {
  const artifactByIndex = new Map(artifactIngredients.map((ingredient) => [ingredient.sourceIndex, ingredient]));
  const artifactIndexes = new Set(artifactByIndex.keys());
  const inputIndexes = new Set<number>();
  for (const ingredient of input.ingredients) {
    if (!artifactIndexes.has(ingredient.sourceIndex) || inputIndexes.has(ingredient.sourceIndex)) {
      throw new RecipeImportError("INVALID_INPUT", "Mapping ingredient tidak sesuai preview artifact.", [
        { field: "ingredients", issue: "Setiap sourceIndex harus ada tepat satu kali dari preview." },
      ]);
    }
    const source = artifactByIndex.get(ingredient.sourceIndex);
    if (!source?.candidates.some((candidate) => candidate.foodId === ingredient.foodId)) {
      throw new RecipeImportError("INVALID_INPUT", "Food mapping tidak sesuai kandidat preview.", [
        { field: "ingredients", issue: "Refresh preview setelah membuat atau memilih Food baru." },
      ]);
    }
    inputIndexes.add(ingredient.sourceIndex);
  }
  if (inputIndexes.size !== artifactIndexes.size) {
    throw new RecipeImportError("INVALID_INPUT", "Mapping ingredient belum lengkap.", [
      { field: "ingredients", issue: "Semua ingredient dari preview harus diselesaikan." },
    ]);
  }
  return [...input.ingredients].sort((left, right) => left.sourceIndex - right.sourceIndex);
}

async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const body = await request.json().catch(() => null);
    if (body === null) return apiError.importer("INVALID_INPUT", "Body request harus berupa JSON yang valid.");

    let input: AdminPublishRecipeInput;
    try {
      input = adminPublishRecipeSchema.parse(body);
    } catch (error) {
      if (error instanceof ZodError) {
        return apiError.importer("INVALID_INPUT", "Payload publish tidak valid.", zodErrorToDetails(error));
      }
      throw error;
    }

    // Idempotent retry path. The artifact may already have been consumed after
    // a successful transaction, so the unique database reference is authoritative.
    const existing = await prisma.recipe.findUnique({
      where: { importArtifactId: input.previewId },
    });
    if (existing) return successResponse(existing);

    const artifact = await loadRecipeImportArtifact(input.previewId, guard.admin.userId);
    const finalIngredients = alignFinalIngredients(input, artifact.ingredients);
    const foodIds = [...new Set(finalIngredients.map((ingredient) => ingredient.foodId))];
    const leaseToken = await claimRecipeImportArtifact(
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

              await tx.$queryRaw(
                Prisma.sql`SELECT "id" FROM "Food" WHERE "id" IN (${Prisma.join(foodIds)}) ORDER BY "id" FOR UPDATE`,
              );

              const foods = await tx.food.findMany({
                where: {
                  id: { in: foodIds },
                  userId: null,
                  deletedAt: null,
                },
                select: {
                  id: true,
                  servingWeight: true,
                  calories: true,
                  protein: true,
                  carbs: true,
                  fat: true,
                  fiber: true,
                  sugar: true,
                  sodium: true,
                },
              });
              if (foods.length !== foodIds.length) {
                throw new RecipeImportError(
                  "INVALID_INPUT",
                  "Resep publik hanya boleh menggunakan Food publik aktif.",
                  [{ field: "ingredients", issue: "Satu atau lebih Food tidak tersedia." }],
                );
              }

              const foodMap = new Map(foods.map((food) => [food.id, food]));
              const calculationInput: RecipeIngredientCalcInput[] = finalIngredients.map((ingredient) => ({
                food: foodMap.get(ingredient.foodId)!,
                weightGrams: ingredient.weightGrams,
              }));
              const nutrition = calculateRecipeNutrition(calculationInput, {
                totalServings: input.recipe.totalServings,
                cookedWeightGrams: input.recipe.cookedWeightGrams,
              });

              const created = await tx.recipe.create({
                data: {
                  userId: null,
                  importArtifactId: artifact.previewId,
                  name: input.recipe.name,
                  photoUrl: null,
                  description: artifact.recipe.description,
                  sourceTitle: artifact.sourceTitle,
                  sourceInstructions: artifact.sourceInstructions,
                  sourceSiteName: artifact.sourceSiteName,
                  sourceUrl: artifact.sourceUrl,
                  sourceServingsText: artifact.sourceServingsText,
                  sourceFetchedAt: artifact.sourceFetchedAt ? new Date(artifact.sourceFetchedAt) : null,
                  sourceContentHash: artifact.sourceContentHash,
                  sourceSnapshotStatus: "ORIGINAL",
                  nutritionIsEstimated: artifact.ingredients.some(
                    (ingredient) => ingredient.weightIsEstimated && ingredient.suggestedWeightGrams !== null,
                  ),
                  totalServings: input.recipe.totalServings,
                  cookedWeightGrams: input.recipe.cookedWeightGrams,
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

              const artifactByIndex = new Map(
                artifact.ingredients.map((ingredient) => [ingredient.sourceIndex, ingredient]),
              );
              await tx.recipeIngredient.createMany({
                data: finalIngredients.map((ingredient) => {
                  const source = artifactByIndex.get(ingredient.sourceIndex)!;
                  return {
                    recipeId: created.id,
                    foodId: ingredient.foodId,
                    weightGrams: ingredient.weightGrams,
                    position: source.sourceIndex,
                    sourceText: source.sourceText,
                    weightIsEstimated: source.weightIsEstimated && source.suggestedWeightGrams !== null,
                  };
                }),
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
      await releaseRecipeImportClaim(input.previewId, leaseToken);
    }

    if (!published) throw new RecipeImportError("IMPORT_UNAVAILABLE", "Recipe tidak berhasil diterbitkan.");

    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "IMPORT",
      entityType: "Recipe",
      entityId: published.id,
    });

    try {
      await consumeRecipeImportArtifact(input.previewId, guard.admin.userId);
    } catch {
      console.warn("[recipe-import] artifact consume deferred after committed publish");
    }

    return createdResponse(published);
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
