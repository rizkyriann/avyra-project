// app/api/v1/admin/recipes/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { z } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { publicFoodWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { adminManualCreateRecipeSchema, recipeListQuerySchema } from "@/lib/schemas/recipe";
import { calculateRecipeNutrition, type RecipeIngredientCalcInput } from "@/lib/services/nutrition";
import { recordAuditLog } from "@/lib/services/auditLog";
import {
  apiError,
  createdResponse,
  handleApiError,
  successResponse,
} from "@/lib/utils/api-response";

// Admin list query = recipeListQuerySchema + includeDeleted
const adminRecipeListQuerySchema = recipeListQuerySchema.extend({
  includeDeleted: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

/**
 * GET /api/v1/admin/recipes?search=&cursor=&limit=&includeDeleted=
 * List public recipes (userId = null) dengan admin privileges.
 *
 * - Admin only via adminGuard()
 * - Hanya return recipe dengan userId = null (admin tidak boleh lihat recipe pribadi user)
 * - Include ingredients + ingredientCount
 * - Cursor pagination
 */
async function getHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const query = adminRecipeListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    const recipes = await prisma.recipe.findMany({
      where: {
        userId: null, // Hanya public recipes
        ...(query.includeDeleted ? {} : { deletedAt: null }),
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
        deletedAt: recipe.deletedAt,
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
 * POST /api/v1/admin/recipes
 * Create public recipe (userId = null).
 *
 * - Admin only
 * - Validasi foods: HARUS food publik (userId = null) & tidak deleted
 * - Calculate nutrition via calculateRecipeNutrition()
 * - Record audit log
 */
async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }

    const input = adminManualCreateRecipeSchema.parse(body);

    // Validate all foods exist, not deleted, and are public (userId = null)
    const foodIds = [...new Set(input.ingredients.map((ing) => ing.foodId))];
    const foods = await prisma.food.findMany({
      where: {
        id: { in: foodIds },
        ...publicFoodWhere,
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
      return apiError.validation(
        "Resep publik hanya boleh menggunakan food publik yang tersedia.",
        [
          {
            field: "ingredients",
            issue: "Semua food harus publik (bukan custom user) & tidak ter-soft-delete",
          },
        ],
      );
    }

    // Map food lookup
    const foodMap = new Map(foods.map((f) => [f.id, f]));

    // Map ingredients ke format RecipeIngredientCalcInput
    const ingredientsWithFood: RecipeIngredientCalcInput[] = input.ingredients.map((ing) => ({
      food: foodMap.get(ing.foodId)!,
      weightGrams: ing.weightGrams,
    }));

    // Calculate nutrition
    const nutrition = calculateRecipeNutrition(ingredientsWithFood, {
      totalServings: input.totalServings,
      cookedWeightGrams: input.cookedWeightGrams,
    });

    // Create recipe + ingredients dalam transaction
    const recipe = await prisma.$transaction(async (tx) => {
      const created = await tx.recipe.create({
        data: {
          userId: null, // Public recipe
          name: input.name,
          photoUrl: input.photoUrl,
          description: input.description,
          totalServings: input.totalServings,
          cookedWeightGrams: input.cookedWeightGrams,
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
        data: input.ingredients.map((ing, position) => ({
          recipeId: created.id,
          foodId: ing.foodId,
          weightGrams: ing.weightGrams,
          position,
        })),
      });

      return created;
    });

    // Record audit log for CREATE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "CREATE",
      entityType: "Recipe",
      entityId: recipe.id,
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
