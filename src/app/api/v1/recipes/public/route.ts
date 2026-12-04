// app/api/v1/recipes/public/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { publicRecipeWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { publicRecipeListQuerySchema } from "@/lib/schemas/recipe";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * GET /api/v1/recipes/public?search=&cursor=&limit=
 * List public recipes (userId = null) yang dikelola admin.
 * Available untuk semua authenticated user (bukan admin-only).
 *
 * - Login wajib via requireAuth()
 * - Hanya return recipe dengan userId = null & deletedAt = null
 * - Cursor pagination
 * - Include ingredientCount untuk UI card
 */
async function getHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const query = publicRecipeListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    const recipes = await prisma.recipe.findMany({
      where: {
        ...publicRecipeWhere,
        ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {}),
      },
      include: {
        ingredients: {
          select: { id: true },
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

export const GET = withApiLogging(getHandler);
