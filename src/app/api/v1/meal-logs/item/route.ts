// app/api/v1/meal-logs/items/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { createMealItemSchema } from "@/lib/schemas/mealLog";
import {
  calculateMealItemNutrition,
  type MealItemNutritionInput,
  type RecipeNutritionPer100g,
} from "@/lib/services/nutrition";
import { createdResponse, handleApiError, apiError } from "@/lib/utils/api-response";
import { toUTCDateOnly } from "@/lib/utils/date";
import { requireAuth } from "@/lib/auth/require-auth"; // ← path & nama diganti
import { accessibleRecipeWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";

async function postHandler(request: NextRequest) {
  try {
    const session = await requireAuth();
    if (!session) {
      return apiError.unauthorized();
    }

    const body = createMealItemSchema.parse(await request.json());

    const profile = await prisma.profile.findUnique({
      where: { id: body.profileId },
      select: { id: true, userId: true, deletedAt: true },
    });
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== session.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    let nutritionInput: MealItemNutritionInput;

    if (body.foodId) {
      const food = await prisma.food.findUnique({ where: { id: body.foodId } });
      if (!food || food.deletedAt || (food.userId !== null && food.userId !== session.userId)) {
        return apiError.validation("Makanan tidak ditemukan.", [
          { field: "foodId", issue: "Makanan tidak ditemukan atau sudah dihapus" },
        ]);
      }
      nutritionInput = { sourceType: "FOOD", food, quantityGrams: body.quantityGrams };
    } else {
      const recipeRaw = await prisma.recipe.findFirst({
        where: {
          id: body.recipeId!,
          ...accessibleRecipeWhere(session.userId),
        },
      });
      if (!recipeRaw) {
        return apiError.validation("Resep tidak ditemukan.", [
          { field: "recipeId", issue: "Resep tidak ditemukan atau sudah dihapus" },
        ]);
      }
      // Extract hanya field yang dibutuhkan RecipeNutritionPer100g untuk kalkulasi
      const recipe: RecipeNutritionPer100g = {
        caloriesPer100g: recipeRaw.caloriesPer100g,
        proteinPer100g: recipeRaw.proteinPer100g,
        carbsPer100g: recipeRaw.carbsPer100g,
        fatPer100g: recipeRaw.fatPer100g,
        fiberPer100g: recipeRaw.fiberPer100g,
        sugarPer100g: recipeRaw.sugarPer100g,
        sodiumPer100g: recipeRaw.sodiumPer100g,
      };
      nutritionInput = { sourceType: "RECIPE", recipe, quantityGrams: body.quantityGrams };
    }

    const snapshot = calculateMealItemNutrition(nutritionInput);
    const date = toUTCDateOnly(body.date);

    const mealItem = await prisma.$transaction(async (tx) => {
      const mealLog = await tx.mealLog.upsert({
        where: {
          profileId_date_mealType: {
            profileId: body.profileId,
            date,
            mealType: body.mealType,
          },
        },
        update: {},
        create: { profileId: body.profileId, date, mealType: body.mealType },
      });

      return tx.mealItem.create({
        data: {
          mealLogId: mealLog.id,
          foodId: body.foodId ?? null,
          recipeId: body.recipeId ?? null,
          quantityGrams: body.quantityGrams,
          ...snapshot,
        },
      });
    });

    return createdResponse(mealItem);
  } catch (error) {
    return handleApiError(error); // sekarang cuma nangkep ZodError/Prisma/NutritionCalculationError
  }
}

export const POST = withApiLogging(postHandler);
