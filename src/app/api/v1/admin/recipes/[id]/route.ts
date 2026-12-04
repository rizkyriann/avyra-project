// app/api/v1/admin/recipes/[id]/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { Prisma } from "@/generated/prisma/client";

import { adminGuard } from "@/lib/auth/require-auth";
import { publicFoodWhere } from "@/lib/auth/food-access";
import { prisma } from "@/lib/db/prisma";
import { adminManualUpdateRecipeSchema, recipeIdParamSchema } from "@/lib/schemas/recipe";
import { calculateRecipeNutrition, type RecipeIngredientCalcInput } from "@/lib/services/nutrition";
import { recordAuditLog, generateDiff, sanitizeForAudit } from "@/lib/services/auditLog";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

type RouteParams = { params: Promise<{ id: string }> };

/**
 * GET /api/v1/admin/recipes/:id
 * Fetch public recipe by ID (admin privileges).
 *
 * - Admin only
 * - Hanya return recipe dengan userId = null
 * - Admin boleh lihat recipe yang sudah di-soft-delete (untuk recovery)
 */
async function getHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = recipeIdParamSchema.parse(await params);

    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: {
            food: {
              select: {
                id: true,
                name: true,
                servingWeight: true,
                calories: true,
                protein: true,
                carbs: true,
                fat: true,
                fiber: true,
                sugar: true,
                sodium: true,
              },
            },
          },
          orderBy: { position: "asc" },
        },
      },
    });

    // Admin tidak boleh akses recipe pribadi user
    if (!recipe || recipe.userId !== null) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    return successResponse({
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
      deletedAt: recipe.deletedAt,
      ingredients: recipe.ingredients.map((ing) => ({
        foodId: ing.foodId,
        foodName: ing.food?.name ?? ing.sourceText ?? ing.normalizedName ?? null,
        weightGrams: ing.weightGrams,
        sourceText: ing.sourceText,
        normalizedName: ing.normalizedName,
        quantityText: ing.quantityText,
        food: ing.food,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/v1/admin/recipes/:id
 * Update public recipe.
 *
 * - Admin only
 * - Hanya bisa update recipe dengan userId = null
 * - Validasi foods: HARUS food publik (userId = null) & tidak deleted
 * - Recalc nutrisi jika ingredients/serving basis berubah
 * - XOR validation setelah merge dengan existing values
 * - Record audit log
 */
async function patchHandler(request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = recipeIdParamSchema.parse(await params);

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }

    const input = adminManualUpdateRecipeSchema.parse(body);

    // Fetch existing recipe
    const existing = await prisma.recipe.findUnique({
      where: { id },
      include: { ingredients: { include: { food: true }, orderBy: { position: "asc" } } },
    });

    // Admin tidak boleh akses recipe pribadi user
    if (!existing || existing.userId !== null) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    // XOR validation setelah merge dengan existing values
    const effectiveServings =
      input.totalServings !== undefined ? input.totalServings : existing.totalServings;
    const effectiveWeight =
      input.cookedWeightGrams !== undefined ? input.cookedWeightGrams : existing.cookedWeightGrams;

    // Validate: harus salah satu saja yang terisi, tidak boleh keduanya atau keduanya null
    if ((effectiveServings != null) === (effectiveWeight != null)) {
      return apiError.validation(
        "Resep harus punya Total Servings ATAU Cooked Weight, tidak boleh keduanya atau tidak sama sekali",
      );
    }

    // If ingredients updated, recalculate nutrition
    let nutrition = null;
    if (input.ingredients) {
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

      const foodMap = new Map(foods.map((f) => [f.id, f]));

      const ingredientsWithFood: RecipeIngredientCalcInput[] = input.ingredients.map((ing) => ({
        food: foodMap.get(ing.foodId)!,
        weightGrams: ing.weightGrams,
      }));

      nutrition = calculateRecipeNutrition(ingredientsWithFood, {
        totalServings: effectiveServings,
        cookedWeightGrams: effectiveWeight,
      });
    } else if (input.totalServings !== undefined || input.cookedWeightGrams !== undefined) {
      // Serving basis changed, recalculate with existing ingredients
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

    // Prepare update data
    const updateData: Prisma.RecipeUpdateInput = {
      name: input.name,
      photoUrl: input.photoUrl,
      description: input.description,
      totalServings: input.totalServings,
      cookedWeightGrams: input.cookedWeightGrams,
    };

    if (nutrition) {
      updateData.caloriesPerServe = nutrition.perServing.calories;
      updateData.proteinPerServe = nutrition.perServing.protein;
      updateData.carbsPerServe = nutrition.perServing.carbs;
      updateData.fatPerServe = nutrition.perServing.fat;
      updateData.fiberPerServe = nutrition.perServing.fiber;
      updateData.sugarPerServe = nutrition.perServing.sugar;
      updateData.sodiumPerServe = nutrition.perServing.sodium;
      updateData.caloriesPer100g = nutrition.per100g.calories;
      updateData.proteinPer100g = nutrition.per100g.protein;
      updateData.carbsPer100g = nutrition.per100g.carbs;
      updateData.fatPer100g = nutrition.per100g.fat;
      updateData.fiberPer100g = nutrition.per100g.fiber;
      updateData.sugarPer100g = nutrition.per100g.sugar;
      updateData.sodiumPer100g = nutrition.per100g.sodium;
    }

    const sourceWasEdited =
      input.name !== undefined ||
      input.description !== undefined ||
      input.ingredients !== undefined ||
      input.totalServings !== undefined ||
      input.cookedWeightGrams !== undefined;
    if (existing.sourceSnapshotStatus !== "NONE" && sourceWasEdited) {
      updateData.sourceSnapshotStatus = "MODIFIED";
    }

    // Update recipe dalam transaction
    const updated = await prisma.$transaction(async (tx) => {
      const recipe = await tx.recipe.update({
        where: { id },
        data: updateData,
      });

      if (input.ingredients) {
        await tx.recipeIngredient.deleteMany({ where: { recipeId: id } });
        await tx.recipeIngredient.createMany({
          data: input.ingredients.map((ing, position) => ({
            recipeId: id,
            foodId: ing.foodId,
            weightGrams: ing.weightGrams,
            position,
          })),
        });
      }

      return recipe;
    });

    // Record audit log for UPDATE action
    const diff = generateDiff(sanitizeForAudit(existing), sanitizeForAudit(input));
    if (Object.keys(diff).length > 0) {
      await recordAuditLog({
        adminId: guard.admin.userId,
        action: "UPDATE",
        entityType: "Recipe",
        entityId: id,
        diff,
      });
    }

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/v1/admin/recipes/:id
 * Soft delete public recipe.
 *
 * - Admin only
 * - Hanya bisa delete recipe dengan userId = null
 * - Soft delete (set deletedAt)
 * - Record audit log
 */
async function deleteHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = recipeIdParamSchema.parse(await params);

    const recipe = await prisma.recipe.findUnique({
      where: { id },
      select: { userId: true, deletedAt: true },
    });

    // Admin tidak boleh akses recipe pribadi user
    if (!recipe || recipe.userId !== null) {
      return apiError.notFound("Resep tidak ditemukan.");
    }

    // Already deleted → 409
    if (recipe.deletedAt) {
      return apiError.conflict("Resep sudah dihapus");
    }

    await prisma.recipe.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Record audit log for DELETE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "DELETE",
      entityType: "Recipe",
      entityId: id,
    });

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
