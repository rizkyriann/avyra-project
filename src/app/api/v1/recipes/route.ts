// app/api/v1/recipes/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { accessibleFoodWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { privateCreateRecipeSchema, recipeListQuerySchema } from "@/lib/schemas/recipe";
import { calculateRecipeNutrition, type RecipeIngredientCalcInput } from "@/lib/services/nutrition";
import { apiError, handleApiError, successResponse, createdResponse } from "@/lib/utils/api-response";

/**
 * GET /api/v1/recipes?search=&cursor=&limit=
 * List recipes milik user yang login, dengan optional search & cursor pagination.
 * PRD Section 13: "User can create recipes which appear in meal logging search".
 *
 * - Login wajib (non-admin)
 * - Soft-deleted recipes tersembunyi (PRD Section 11: "disappear from search")
 * - Cursor pagination untuk performa di list besar
 * - Order by name ascending
 */
async function getHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const query = recipeListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    const recipes = await prisma.recipe.findMany({
      where: {
        userId: authed.userId,
        deletedAt: null,
        ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {}),
      },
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
      orderBy: [{ name: "asc" }, { id: "asc" }],
      cursor: query.cursor ? { id: query.cursor } : undefined,
      skip: query.cursor ? 1 : 0,
      take: query.limit + 1,
    });

    const hasMore = recipes.length > query.limit;
    const items = recipes.slice(0, query.limit);
    const nextCursor = hasMore ? items[items.length - 1]?.id : null;

    return successResponse({
      data: items.map((recipe) => ({
        id: recipe.id,
        name: recipe.name,
        description: recipe.description,
        photoUrl: recipe.photoUrl,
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
        ingredientCount: recipe.ingredients.length,
      })),
      pagination: {
        cursor: nextCursor,
        hasMore,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/recipes
 * Create recipe baru dengan ingredients.
 * PRD Section 13:
 * - Minimal 1 ingredient
 * - Total Servings ATAU Final Cooked Weight (mutually exclusive)
 * - Nutrisi dihitung & disimpan denormalized (task 2.6.2)
 * - userId selalu dari session (client tidak bisa inject)
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = privateCreateRecipeSchema.parse(await request.json());

    // Validate all foods exist & not deleted
    const foodIds = [...new Set(body.ingredients.map((ing) => ing.foodId))];
    const foods = await prisma.food.findMany({
      where: {
        id: { in: foodIds },
        ...accessibleFoodWhere(authed.userId),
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
      return apiError.validation("Beberapa food tidak ditemukan atau sudah dihapus", [
           {
             field: "ingredients",
             issue: "Semua food harus tersedia untuk user dan tidak ter-soft-delete",
           },
      ]);
    }

    // Map food lookup
    const foodMap = new Map(foods.map((f) => [f.id, f]));

    // Map ingredients ke format RecipeIngredientCalcInput
    const ingredientsWithFood: RecipeIngredientCalcInput[] = body.ingredients.map((ing) => ({
      food: foodMap.get(ing.foodId)!,
      weightGrams: ing.weightGrams,
    }));

    // Calculate nutrition (task 2.6.2)
    const nutrition = calculateRecipeNutrition(ingredientsWithFood, {
      totalServings: body.totalServings,
      cookedWeightGrams: body.cookedWeightGrams,
    });

    // Create recipe + ingredients dalam transaction
    const recipe = await prisma.$transaction(async (tx) => {
      const created = await tx.recipe.create({
        data: {
          userId: authed.userId,
          name: body.name,
          photoUrl: body.photoUrl,
          description: body.description,
          totalServings: body.totalServings,
          cookedWeightGrams: body.cookedWeightGrams,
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
        data: body.ingredients.map((ing, position) => ({
          recipeId: created.id,
          foodId: ing.foodId,
          weightGrams: ing.weightGrams,
          position,
        })),
      });

      return created;
    });

    return createdResponse({
      id: recipe.id,
      name: recipe.name,
      description: recipe.description,
      photoUrl: recipe.photoUrl,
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
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
