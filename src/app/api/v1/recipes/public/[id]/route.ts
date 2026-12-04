// app/api/v1/recipes/public/[id]/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { publicRecipeWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { recipeIdParamSchema } from "@/lib/schemas/recipe";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * GET /api/v1/recipes/public/:id
 * Fetch detail public recipe by ID.
 *
 * - Login wajib
 * - Hanya return recipe dengan userId = null & deletedAt = null
 * - Include ingredients dengan food name
 */
async function getHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = recipeIdParamSchema.parse(await params);

    const recipe = await prisma.recipe.findFirst({
      where: {
        id,
        ...publicRecipeWhere,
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
    });

    // Validasi: harus ada, tidak deleted, dan userId harus null (public recipe)
    if (!recipe) {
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

export const GET = withApiLogging(getHandler);
