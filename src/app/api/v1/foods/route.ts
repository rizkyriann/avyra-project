// app/api/v1/foods/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { accessibleRecipeWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { createUserFoodSchema, publicFoodSearchQuerySchema } from "@/lib/schemas/food";
import {
  apiError,
  createdResponse,
  handleApiError,
  successResponse,
} from "@/lib/utils/api-response";

/**
 * Satu bentuk item untuk hasil gabungan Food + Recipe — PRD Section 13:
 * "Recipes behave exactly like Foods everywhere: they appear in the same
 * search results during meal logging". `type` jadi discriminator supaya
 * client tahu harus kirim foodId atau recipeId saat log (task 2.3.2),
 * sisanya dibuat seragam: nutrisi selalu untuk basis `servingWeight`
 * gram, sehingga live preview di UI cukup satu rumus untuk keduanya
 * (calculateNutritionFromSource di lib/services/nutrition.ts).
 */
interface UnifiedSearchItem {
  id: string;
  type: "FOOD" | "RECIPE";
  name: string;
  description: string | null;
  photoUrl: string | null;
  category: { id: string; name: string } | null;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  isCustom?: boolean;
}

/**
 * GET /api/v1/foods?search=&category=&limit=
 * Realtime search untuk meal logging (PRD Section 12 flow step 4):
 * hasil gabungan Food DB (kurasi admin) + Recipe milik user yang login,
 * dalam satu list terurut nama.
 *
 * - Login wajib (requireAuth), tapi TIDAK admin-only — ini endpoint
 *   publik untuk semua user (beda dengan /api/v1/admin/foods).
 * - Soft-deleted Food/Recipe tidak pernah muncul (PRD Section 11:
 *   "disappear from search").
 * - Recipe privat per User (PRD Section 13) — hanya milik sendiri.
 */
async function getHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const query = publicFoodSearchQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    // Filter kategori hanya berlaku untuk Food — Recipe tidak punya
    // kategori (schema.prisma), jadi saat filter kategori aktif, hasil
    // hanya berisi Food.
    const includeRecipes = !query.category;

    const [foods, recipes] = await Promise.all([
      prisma.food.findMany({
        where: {
          deletedAt: null,
          category: { deletedAt: null },
          OR: [{ userId: null }, { userId: authed.userId }],
          ...(query.search
            ? {
                AND: {
                  OR: [
                    { name: { contains: query.search, mode: "insensitive" } },
                    { category: { name: { contains: query.search, mode: "insensitive" } } },
                  ],
                },
              }
            : {}),
          ...(query.category ? { categoryId: query.category } : {}),
        },
        include: { category: { select: { id: true, name: true } } },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        take: query.limit,
      }),
      includeRecipes
        ? prisma.recipe.findMany({
            where: {
              ...accessibleRecipeWhere(authed.userId),
              ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {}),
            },
            orderBy: [{ name: "asc" }, { id: "asc" }],
            take: query.limit,
          })
        : Promise.resolve([]),
    ]);

    const foodItems: UnifiedSearchItem[] = foods.map((food) => ({
      id: food.id,
      type: "FOOD",
      name: food.name,
      description: food.description,
      photoUrl: null,
      category: food.category,
      servingType: food.servingType,
      servingWeight: food.servingWeight,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      sugar: food.sugar,
      sodium: food.sodium,
      isCustom: food.userId !== null,
    }));

    // Recipe dinormalisasi ke basis 100g — konsisten dengan
    // recipeAsNutritionSource() yang dipakai saat menghitung snapshot
    // MealItem, jadi angka preview di search = angka yang tersimpan.
    const recipeItems: UnifiedSearchItem[] = recipes.map((recipe) => ({
      id: recipe.id,
      type: "RECIPE",
      name: recipe.name,
      description: recipe.description,
      photoUrl: recipe.photoUrl,
      category: null,
      servingType: "gram",
      servingWeight: 100,
      calories: recipe.caloriesPer100g,
      protein: recipe.proteinPer100g,
      carbs: recipe.carbsPer100g,
      fat: recipe.fatPer100g,
      fiber: recipe.fiberPer100g,
      sugar: recipe.sugarPer100g,
      sodium: recipe.sodiumPer100g,
      isCustom: recipe.userId !== null,
    }));

    // Gabung lalu urutkan ulang by name supaya Food & Recipe interleaved
    // dalam satu list (bukan dua blok terpisah), lalu potong ke limit.
    const items = [...foodItems, ...recipeItems]
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
      .slice(0, query.limit);

    return successResponse(items);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);

/**
 * POST /api/v1/foods
 * Create a private food owned by the authenticated user.
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }

    const input = createUserFoodSchema.parse(body);
    const category = await prisma.foodCategory.findFirst({
      where: { id: input.categoryId, deletedAt: null },
      select: { id: true },
    });
    if (!category) {
      return apiError.validation("Kategori tidak ditemukan.", [
        { field: "categoryId", issue: "Kategori tidak ditemukan atau sudah dihapus" },
      ]);
    }

    const food = await prisma.food.create({
      data: { ...input, userId: authed.userId },
      include: { category: { select: { id: true, name: true } } },
    });

    return createdResponse({ ...food, isCustom: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
