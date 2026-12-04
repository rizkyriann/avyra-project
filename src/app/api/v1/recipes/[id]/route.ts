// app/api/v1/recipes/[id]/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { accessibleFoodWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { privateUpdateRecipeSchema, recipeIdParamSchema } from "@/lib/schemas/recipe";
import { calculateRecipeNutrition, type RecipeIngredientCalcInput } from "@/lib/services/nutrition";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * GET /api/v1/recipes/:id
 * Fetch recipe by ID. User dapat melihat recipe miliknya saja.
 * PRD Section 13: "User recipes are private".
 */
async function getHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = recipeIdParamSchema.parse(await params);

    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
          ingredients: {
            include: {
              food: {
                select: { id: true, name: true },
              },
            },
            orderBy: { position: "asc" },
          },
      },
    });

    if (!recipe || recipe.deletedAt || recipe.userId !== authed.userId) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    return successResponse({
      id: recipe.id,
      name: recipe.name,
      description: recipe.description,
      photoUrl: recipe.photoUrl,
      sourceSiteName: recipe.sourceSiteName,
      sourceUrl: recipe.sourceUrl,
      totalServings: recipe.totalServings,
      cookedWeightGrams: recipe.cookedWeightGrams,
      caloriesPerServe: recipe.caloriesPerServe,
      proteinPerServe: recipe.proteinPerServe,
      carbsPerServe: recipe.carbsPerServe,
      fatPerServe: recipe.fatPerServe,
      fiberPerServe: recipe.fiberPerServe,
      sugarPerServe: recipe.sugarPerServe,
      sodiumPerServe: recipe.sodiumPerServe,
      caloriesPer100g: recipe.caloriesPer100g,
      proteinPer100g: recipe.proteinPer100g,
      carbsPer100g: recipe.carbsPer100g,
      fatPer100g: recipe.fatPer100g,
      fiberPer100g: recipe.fiberPer100g,
      sugarPer100g: recipe.sugarPer100g,
      sodiumPer100g: recipe.sodiumPer100g,
      ingredients: recipe.ingredients.map((ing) => ({
        foodId: ing.foodId,
        foodName: ing.food?.name ?? ing.sourceText ?? ing.normalizedName ?? null,
        weightGrams: ing.weightGrams,
        sourceText: ing.sourceText,
        normalizedName: ing.normalizedName,
        quantityText: ing.quantityText,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/v1/recipes/:id
 * Update recipe. PRD Section 13: "edit ingredient recipe tidak mengubah
 * snapshot MealItem historis" — jadi cukup update field recipe sendiri,
 * MealItem tetap pakai snapshot yang lama (bukan recalc on the fly).
 */
async function patchHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = recipeIdParamSchema.parse(await params);
    const body = privateUpdateRecipeSchema.parse(await request.json());

    // Fetch existing recipe
    const existing = await prisma.recipe.findUnique({
      where: { id },
      include: { ingredients: { include: { food: true }, orderBy: { position: "asc" } } },
    });

    if (!existing || existing.deletedAt || existing.userId !== authed.userId) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    const effectiveServings =
      body.totalServings !== undefined ? body.totalServings : existing.totalServings;
    const effectiveWeight =
      body.cookedWeightGrams !== undefined ? body.cookedWeightGrams : existing.cookedWeightGrams;

    if ((effectiveServings != null) === (effectiveWeight != null)) {
      return apiError.validation(
        "Resep harus punya Total Servings ATAU Cooked Weight, tidak boleh keduanya atau tidak sama sekali",
      );
    }

    // If ingredients updated, recalculate nutrition
    let nutrition = null;
    if (body.ingredients) {
      const foodIds = [...new Set(body.ingredients.map((ing) => ing.foodId))];
      const foods = await prisma.food.findMany({
        where: { id: { in: foodIds }, ...accessibleFoodWhere(authed.userId) },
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
        return apiError.validation("Beberapa food tidak ditemukan", [
          {
            field: "ingredients",
            issue: "Semua food harus tersedia untuk user dan tidak ter-soft-delete",
          },
        ]);
      }

      const foodMap = new Map(foods.map((f) => [f.id, f]));

      const ingredientsWithFood: RecipeIngredientCalcInput[] = body.ingredients.map((ing) => ({
        food: foodMap.get(ing.foodId)!,
        weightGrams: ing.weightGrams,
      }));

      nutrition = calculateRecipeNutrition(ingredientsWithFood, {
        totalServings: effectiveServings,
        cookedWeightGrams: effectiveWeight,
      });
    } else if (body.totalServings !== undefined || body.cookedWeightGrams !== undefined) {
      // Serving basis changed, recalculate
      const ingredientsWithFood: RecipeIngredientCalcInput[] = [];
      for (const ing of existing.ingredients) {
        if (!ing.food || ing.weightGrams == null) {
          return apiError.validation("Recipe ini tidak memiliki Food ingredient yang lengkap.");
        }
        ingredientsWithFood.push({ food: ing.food, weightGrams: ing.weightGrams });
      }

      nutrition = calculateRecipeNutrition(ingredientsWithFood, {
        totalServings: effectiveServings,
        cookedWeightGrams: effectiveWeight,
      });
    }

    const sourceWasEdited =
      body.name !== undefined ||
      body.description !== undefined ||
      body.ingredients !== undefined ||
      body.totalServings !== undefined ||
      body.cookedWeightGrams !== undefined;

    // Update recipe dalam transaction
    const updated = await prisma.$transaction(async (tx) => {
      const recipe = await tx.recipe.update({
        where: { id },
        data: {
          name: body.name,
          photoUrl: body.photoUrl,
          description: body.description,
          totalServings: body.totalServings,
          cookedWeightGrams: body.cookedWeightGrams,
          ...(existing.sourceSnapshotStatus !== "NONE" && sourceWasEdited
            ? { sourceSnapshotStatus: "MODIFIED" }
            : {}),
          ...(nutrition && {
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
          }),
        },
      });

      if (body.ingredients) {
        await tx.recipeIngredient.deleteMany({ where: { recipeId: id } });
        await tx.recipeIngredient.createMany({
          data: body.ingredients.map((ing, position) => ({
            recipeId: id,
            foodId: ing.foodId,
            weightGrams: ing.weightGrams,
            position,
          })),
        });
      }

      return recipe;
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/v1/recipes/:id
 * Soft delete recipe. PRD Section 11: "disappear from search".
 * MealItems yang sudah log tidak terhapus (PRD Section 18: snapshot integrity).
 */
async function deleteHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = recipeIdParamSchema.parse(await params);

    const recipe = await prisma.recipe.findUnique({
      where: { id },
      select: { userId: true, deletedAt: true },
    });

    if (!recipe || recipe.deletedAt || recipe.userId !== authed.userId) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    // Delete already → 409
    if (recipe.deletedAt) {
      return apiError.conflict("Resep sudah dihapus");
    }

    await prisma.recipe.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
