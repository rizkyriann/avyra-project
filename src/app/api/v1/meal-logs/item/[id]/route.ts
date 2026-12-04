// app/api/v1/meal-logs/item/[id]/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { mealItemIdParamSchema, updateMealItemSchema } from "@/lib/schemas/mealLog";
import {
  calculateMealItemNutrition,
  type MealItemNutritionInput,
  type RecipeNutritionPer100g,
} from "@/lib/services/nutrition";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * PATCH /api/v1/meal-logs/items/:id
 * Update MealItem quantity (hanya quantityGrams yang bisa diubah).
 * Mengganti foodId/recipeId tidak didukung — kalau perlu ganti,
 * user hapus item lalu buat baru (PRD Section 18: snapshot integrity).
 *
 * - Recalculate nutrition snapshot berdasarkan quantityGrams baru
 * - Ownership check via profile.userId
 */
async function patchHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuth();
    if (!session) return apiError.unauthorized();

    const { id } = mealItemIdParamSchema.parse(await params);
    const body = updateMealItemSchema.parse(await request.json());

    // Fetch MealItem + MealLog + Profile untuk ownership check
    const mealItem = await prisma.mealItem.findUnique({
      where: { id },
      include: {
        mealLog: {
          select: { profileId: true, profile: { select: { userId: true, deletedAt: true } } },
        },
        food: {
          select: {
            servingWeight: true,
            calories: true,
            protein: true,
            carbs: true,
            fat: true,
            fiber: true,
            sugar: true,
           sodium: true,
            userId: true,
            deletedAt: true,
          },
        },
        recipe: {
          select: {
            userId: true,
            deletedAt: true,
            nutritionSource: true,
            caloriesPer100g: true,
            proteinPer100g: true,
            carbsPer100g: true,
            fatPer100g: true,
            fiberPer100g: true,
            sugarPer100g: true,
            sodiumPer100g: true,
            ingredients: {
              select: {
                food: {
                  select: { userId: true, deletedAt: true },
                },
              },
            },
          },
        },
      },
    });

    if (!mealItem) return apiError.notFound("MealItem tidak ditemukan.");

    const profile = mealItem.mealLog.profile;
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== session.userId) {
      return apiError.forbidden("Anda tidak memiliki akses ke item ini.");
    }

    let nutritionInput: MealItemNutritionInput;
    if (mealItem.food) {
      if (
        mealItem.food.deletedAt ||
        (mealItem.food.userId !== null && mealItem.food.userId !== session.userId)
      ) {
        return apiError.validation("Sumber makanan sudah tidak tersedia.", [
          { field: "id", issue: "Food sudah dihapus atau tidak dapat diakses" },
        ]);
      }

      nutritionInput = {
        sourceType: "FOOD",
        food: mealItem.food,
        quantityGrams: body.quantityGrams,
      };
    } else if (mealItem.recipe) {
      const recipe = mealItem.recipe;
      const validIngredients =
        recipe.nutritionSource === "AI_ESTIMATED" ||
        recipe.ingredients.every(({ food }) => {
          if (!food) return false;
          return recipe.userId === null
            ? food.userId === null && food.deletedAt === null
            : food.deletedAt === null &&
                (food.userId === null || food.userId === session.userId);
        });
      const recipeAccessible =
        recipe.deletedAt === null &&
        (recipe.userId === null || recipe.userId === session.userId) &&
        validIngredients;

      if (!recipeAccessible) {
        return apiError.validation("Sumber resep sudah tidak tersedia.", [
          { field: "id", issue: "Resep atau ingredient-nya sudah dihapus atau tidak dapat diakses" },
        ]);
      }

      const recipeNutrition: RecipeNutritionPer100g = {
        caloriesPer100g: recipe.caloriesPer100g,
        proteinPer100g: recipe.proteinPer100g,
        carbsPer100g: recipe.carbsPer100g,
        fatPer100g: recipe.fatPer100g,
        fiberPer100g: recipe.fiberPer100g,
        sugarPer100g: recipe.sugarPer100g,
        sodiumPer100g: recipe.sodiumPer100g,
      };
      nutritionInput = {
        sourceType: "RECIPE",
        recipe: recipeNutrition,
        quantityGrams: body.quantityGrams,
      };
    } else {
      return apiError.validation("Sumber meal item tidak tersedia.", [
        { field: "id", issue: "Food atau Recipe sumber tidak ditemukan" },
      ]);
    }

    const newSnapshot = calculateMealItemNutrition(nutritionInput);

    // Update MealItem dengan quantityGrams & snapshot baru
    const updated = await prisma.mealItem.update({
      where: { id },
      data: {
        quantityGrams: body.quantityGrams,
        ...newSnapshot,
      },
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/v1/meal-logs/items/:id
 * Hapus MealItem. MealLog container tetap ada (PRD Section 18:
 * "MealLog records persist even with no items to preserve history").
 */
async function deleteHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuth();
    if (!session) return apiError.unauthorized();

    const { id } = mealItemIdParamSchema.parse(await params);

    // Fetch MealItem untuk ownership check
    const mealItem = await prisma.mealItem.findUnique({
      where: { id },
      select: {
        mealLog: {
          select: { profile: { select: { userId: true, deletedAt: true } } },
        },
      },
    });

    if (!mealItem) return apiError.notFound("MealItem tidak ditemukan.");

    const profile = mealItem.mealLog.profile;
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== session.userId) {
      return apiError.forbidden("Anda tidak memiliki akses ke item ini.");
    }

    // Delete MealItem
    await prisma.mealItem.delete({ where: { id } });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
