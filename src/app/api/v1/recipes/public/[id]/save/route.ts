// app/api/v1/recipes/public/[id]/save/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { publicFoodWhere, publicRecipeWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { recipeIdParamSchema } from "@/lib/schemas/recipe";
import { apiError, createdResponse, handleApiError } from "@/lib/utils/api-response";

/**
 * POST /api/v1/recipes/public/:id/save
 * Fork/copy public recipe ke resep pribadi user.
 *
 * - Login wajib
 * - Validasi source recipe: harus ada, userId = null, deletedAt = null
 * - Validasi ingredients: semua food harus publik (userId = null) & tidak deleted
 * - Copy semua field recipe + ingredients ke resep baru milik user
 * - Nutrisi di-copy langsung (tidak recalc) — snapshot frozen
 */
async function postHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = recipeIdParamSchema.parse(await params);

    // Fetch source recipe dengan ingredients
    const sourceRecipe = await prisma.recipe.findFirst({
      where: {
        id,
        ...publicRecipeWhere,
      },
      include: {
        ingredients: {
          select: {
            foodId: true,
            weightGrams: true,
            position: true,
            sourceText: true,
            normalizedName: true,
            quantityText: true,
            weightIsEstimated: true,
          },
          orderBy: { position: "asc" },
        },
      },
    });

    // Validasi: harus ada, tidak deleted, dan userId harus null (public recipe)
    if (!sourceRecipe) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    if (sourceRecipe.nutritionSource === "FOOD_DATABASE") {
      if (sourceRecipe.ingredients.some((ing) => !ing.foodId || ing.weightGrams == null)) {
        return apiError.validation("Recipe source-only belum dapat disimpan melalui flow manual.");
      }

      // Manual public recipes must still reference active public Foods.
      const foodIds = [
        ...new Set(
          sourceRecipe.ingredients
            .map((ing) => ing.foodId)
            .filter((foodId): foodId is string => foodId !== null),
        ),
      ];
      const foods = await prisma.food.findMany({
        where: {
          id: { in: foodIds },
          ...publicFoodWhere,
        },
        select: { id: true },
      });

      if (foods.length !== foodIds.length) {
        return apiError.validation(
          "Resep ini menggunakan ingredient yang tidak tersedia. Hubungi admin.",
          [
            {
              field: "ingredients",
              issue: "Semua food ingredient harus food publik & tidak ter-soft-delete",
            },
          ],
        );
      }
    }

    // Transaction: copy recipe + ingredients
    const forkedRecipe = await prisma.$transaction(async (tx) => {
      // Create recipe baru milik user
      const created = await tx.recipe.create({
        data: {
          userId: authed.userId,
          name: sourceRecipe.name,
          photoUrl: sourceRecipe.photoUrl,
          description: sourceRecipe.description,
          sourceTitle: sourceRecipe.sourceTitle,
          sourceInstructions: sourceRecipe.sourceInstructions,
          sourceRawText: sourceRecipe.sourceRawText,
          sourceSiteName: sourceRecipe.sourceSiteName,
          sourceUrl: sourceRecipe.sourceUrl,
          sourceServingsText: sourceRecipe.sourceServingsText,
          sourceFetchedAt: sourceRecipe.sourceFetchedAt,
          sourceContentHash: sourceRecipe.sourceContentHash,
          sourceSnapshotStatus: sourceRecipe.sourceSnapshotStatus,
          nutritionIsEstimated: sourceRecipe.nutritionIsEstimated,
          nutritionSource: sourceRecipe.nutritionSource,
          nutritionConfidence: sourceRecipe.nutritionConfidence,
          nutritionNote: sourceRecipe.nutritionNote,
          totalServings: sourceRecipe.totalServings,
          cookedWeightGrams: sourceRecipe.cookedWeightGrams,
          // Copy semua nilai nutrisi tanpa recalc (frozen snapshot)
          caloriesPerServe: sourceRecipe.caloriesPerServe,
          proteinPerServe: sourceRecipe.proteinPerServe,
          carbsPerServe: sourceRecipe.carbsPerServe,
          fatPerServe: sourceRecipe.fatPerServe,
          fiberPerServe: sourceRecipe.fiberPerServe,
          sugarPerServe: sourceRecipe.sugarPerServe,
          sodiumPerServe: sourceRecipe.sodiumPerServe,
          caloriesPer100g: sourceRecipe.caloriesPer100g,
          proteinPer100g: sourceRecipe.proteinPer100g,
          carbsPer100g: sourceRecipe.carbsPer100g,
          fatPer100g: sourceRecipe.fatPer100g,
          fiberPer100g: sourceRecipe.fiberPer100g,
          sugarPer100g: sourceRecipe.sugarPer100g,
          sodiumPer100g: sourceRecipe.sodiumPer100g,
        },
      });

      // Duplicate ingredients
      await tx.recipeIngredient.createMany({
        data: sourceRecipe.ingredients.map((ing) => ({
          recipeId: created.id,
          foodId: ing.foodId,
          weightGrams: ing.weightGrams,
          position: ing.position,
          sourceText: ing.sourceText,
          normalizedName: ing.normalizedName,
          quantityText: ing.quantityText,
          weightIsEstimated: ing.weightIsEstimated,
        })),
      });

      return created;
    });

    return createdResponse({
      id: forkedRecipe.id,
      name: forkedRecipe.name,
      description: forkedRecipe.description,
      photoUrl: forkedRecipe.photoUrl,
      totalServings: forkedRecipe.totalServings,
      cookedWeightGrams: forkedRecipe.cookedWeightGrams,
      caloriesPerServe: forkedRecipe.caloriesPerServe,
      proteinPerServe: forkedRecipe.proteinPerServe,
      carbsPerServe: forkedRecipe.carbsPerServe,
      fatPerServe: forkedRecipe.fatPerServe,
      fiberPerServe: forkedRecipe.fiberPerServe,
      sugarPerServe: forkedRecipe.sugarPerServe,
      sodiumPerServe: forkedRecipe.sodiumPerServe,
      caloriesPer100g: forkedRecipe.caloriesPer100g,
      proteinPer100g: forkedRecipe.proteinPer100g,
      carbsPer100g: forkedRecipe.carbsPer100g,
      fatPer100g: forkedRecipe.fatPer100g,
      fiberPer100g: forkedRecipe.fiberPer100g,
      sugarPer100g: forkedRecipe.sugarPer100g,
      sodiumPer100g: forkedRecipe.sodiumPer100g,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
