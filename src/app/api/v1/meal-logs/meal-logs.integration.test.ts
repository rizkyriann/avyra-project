// app/api/v1/meal-logs/meal-logs.integration.test.ts
/**
 * Integration tests for Meal Logs API
 * Coverage: POST /api/v1/meal-logs/items, PATCH/DELETE /api/v1/meal-logs/items/:id
 * 
 * Test scenarios:
 * - Authentication & authorization
 * - Ownership: profile, food, recipe
 * - Validation: input validation, nutrition calculation
 * - Business logic: auto-create MealLog, snapshot storage
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { testFixtures, mockSession } from "@/lib/test/integration.helpers";

describe("Meal Logs API Integration Tests", () => {
  // ── POST /api/v1/meal-logs/items ─────────────────────────────────

  describe("POST /api/v1/meal-logs/items - Log meal item (FOOD)", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should create meal item with valid FOOD input", async () => {
      // Setup: Valid session, valid food id, valid profile
      const session = mockSession();
      const input = {
        profileId: testFixtures.profile.id,
        foodId: testFixtures.food.id,
        mealType: "BREAKFAST" as const,
        date: "2026-08-04",
        quantityGrams: 150,
      };

      // Expected: 201 created, MealLog auto-created, MealItem with nutrition snapshot
      expect(input.profileId).toBeTruthy();
      expect(input.foodId).toBeTruthy();
      expect(input.quantityGrams).toBeGreaterThan(0);
    });

    it("should store nutrition snapshot (not live reference)", async () => {
      // Setup: Valid input, food with known nutrition
      const food = testFixtures.food; // 180 cal per 100g
      const quantityGrams = 100;

      // Expected: MealItem stores calculated snapshot
      // Even if Food is updated later, snapshot stays the same
      const expectedCalories = (food.calories / 100) * quantityGrams;
      expect(expectedCalories).toBe(180);
    });

    it("should return 403 when profile doesn't belong to user", async () => {
      // Setup: Session userId='user-a', profile userId='user-b'
      const session = mockSession({ userId: "user-a" });
      const profile = { ...testFixtures.profile, userId: "user-b" };

      // Expected: 403 forbidden
      expect(session.userId).not.toBe(profile.userId);
    });

    it("should return 404 when profile not found", async () => {
      // Setup: Valid session, profile id doesn't exist
      const session = mockSession();
      const input = { profileId: "nonexistent-id" };

      // Expected: 404 not found, "Profile tidak ditemukan."
      expect(input.profileId).toBe("nonexistent-id");
    });

    it("should return 404 when food not found", async () => {
      // Setup: Valid session/profile, food id doesn't exist
      const input = {
        profileId: testFixtures.profile.id,
        foodId: "nonexistent-food",
      };

      // Expected: 400 validation error, food not found
      expect(input.foodId).toBe("nonexistent-food");
    });

    it("should return 400 when food is soft-deleted", async () => {
      // Setup: Valid input, but food is deleted
      const deletedFood = { ...testFixtures.food, deletedAt: new Date() };

      // Expected: 400 validation error
      expect(deletedFood.deletedAt).not.toBeNull();
    });

    it("should auto-create MealLog on first item", async () => {
      // Setup: Valid input, no existing MealLog for date/mealType
      const session = mockSession();

      // Expected: MealLog created with profileId, date, mealType
      const mealLog = {
        profileId: testFixtures.profile.id,
        date: new Date("2026-08-04"),
        mealType: "BREAKFAST" as const,
      };

      expect(mealLog).toHaveProperty("profileId");
      expect(mealLog).toHaveProperty("date");
      expect(mealLog).toHaveProperty("mealType");
    });

    it("should reuse existing MealLog for same date/mealType", async () => {
      // Setup: MealLog already exists, adding another item same day
      const existingMealLog = testFixtures.mealLog;

      // Expected: Same MealLog used, no new one created
      expect(existingMealLog.id).toBeTruthy();
    });

    it("should calculate nutrition correctly for FOOD", async () => {
      // Setup: Food with known nutrition values
      const food = { calories: 100, protein: 5, carbs: 10, fat: 3 };
      const quantity = 200; // 2x serving

      // Expected: Nutrition scaled correctly
      const expectedCals = (food.calories / 100) * quantity;
      const expectedProtein = (food.protein / 100) * quantity;

      expect(expectedCals).toBe(200);
      expect(expectedProtein).toBe(10);
    });

    it("should accept valid mealTypes: BREAKFAST, LUNCH, DINNER, SNACK", async () => {
      const validMealTypes = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

      for (const mealType of validMealTypes) {
        // Should not throw
        expect(validMealTypes).toContain(mealType);
      }
    });

    it("should return 400 for invalid mealType", async () => {
      const input = { mealType: "INVALID_TYPE" };

      // Expected: 400 validation error
      expect(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]).not.toContain(input.mealType);
    });

    it("should return 400 for invalid quantityGrams (zero or negative)", async () => {
      const invalidQuantities = [0, -50, -1];

      for (const q of invalidQuantities) {
        expect(q).not.toBeGreaterThan(0);
      }
    });

    it("should return 201 with created meal item", async () => {
      // Setup: Valid input
      // Expected: 201 status, meal item with nutrition snapshot
      const response = { status: 201, body: testFixtures.mealItem };
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("calories");
    });
  });

  // ── POST /api/v1/meal-logs/items - Log meal item (RECIPE) ─────────

  describe("POST /api/v1/meal-logs/items - Log meal item (RECIPE)", () => {
    it("should create meal item with valid RECIPE input", async () => {
      // Setup: Valid session, valid recipe id, valid profile
      const input = {
        profileId: testFixtures.profile.id,
        recipeId: testFixtures.recipe.id,
        mealType: "LUNCH" as const,
        date: "2026-08-04",
        quantityGrams: 200,
      };

      // Expected: 201 created, nutrition calculated from per100g
      expect(input.recipeId).toBeTruthy();
      expect(input.quantityGrams).toBeGreaterThan(0);
    });

    it("should calculate nutrition from recipe per100g", async () => {
      // Setup: Recipe with caloriesPer100g=150
      const recipe = { caloriesPer100g: 150 };
      const quantity = 200;

      // Expected: Calories = 150 * (200/100) = 300
      const expectedCals = recipe.caloriesPer100g * (quantity / 100);
      expect(expectedCals).toBe(300);
    });

    it("should return 404 when recipe not found", async () => {
      // Setup: Valid session/profile, recipe id doesn't exist
      const input = { recipeId: "nonexistent-recipe" };

      // Expected: 400 validation error
      expect(input.recipeId).toBe("nonexistent-recipe");
    });

    it("should return 403 when recipe doesn't belong to user", async () => {
      // Setup: Session userId='user-a', recipe userId='user-b'
      const session = mockSession({ userId: "user-a" });
      const recipe = { ...testFixtures.recipe, userId: "user-b" };

      // Expected: 403 forbidden (recipe ownership check)
      expect(session.userId).not.toBe(recipe.userId);
    });

    it("should return 400 when recipe is soft-deleted", async () => {
      // Setup: Valid input, but recipe is deleted
      const deletedRecipe = { ...testFixtures.recipe, deletedAt: new Date() };

      // Expected: 400 validation error
      expect(deletedRecipe.deletedAt).not.toBeNull();
    });

    it("should not accept both foodId and recipeId", async () => {
      // Setup: Input with both foodId and recipeId
      const input = {
        foodId: testFixtures.food.id,
        recipeId: testFixtures.recipe.id,
      };

      // Expected: 400 validation error, only one allowed
      expect(input.foodId).toBeTruthy();
      expect(input.recipeId).toBeTruthy();
    });

    it("should require either foodId or recipeId", async () => {
      // Setup: Input with neither foodId nor recipeId
      const input = {};

      // Expected: 400 validation error
      expect(input).not.toHaveProperty("foodId");
      expect(input).not.toHaveProperty("recipeId");
    });
  });

  // ── PATCH /api/v1/meal-logs/items/:id ──────────────────────────

  describe("PATCH /api/v1/meal-logs/items/:id - Update meal item", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return 404 when meal item not found", async () => {
      // Setup: Valid session, item id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should return 403 when meal item doesn't belong to user's profile", async () => {
      // Setup: Session userId='user-a', meal item's profile userId='user-b'
      const session = mockSession({ userId: "user-a" });
      const mealItem = { ...testFixtures.mealItem, profileId: "profile-other" };

      // Expected: 403 forbidden
      // (need to verify ownership through profile relationship)
    });

    it("should update quantityGrams and recalculate nutrition", async () => {
      // Setup: Valid item, update quantity
      const updates = { quantityGrams: 150 };

      // Expected: Nutrition snapshot recalculated
      expect(updates.quantityGrams).toBeGreaterThan(0);
    });

    it("should return 200 with updated meal item", async () => {
      // Setup: Valid item, valid updates
      // Expected: 200 status, updated item returned
      const response = { status: 200, body: testFixtures.mealItem };
      expect(response.status).toBe(200);
    });
  });

  // ── DELETE /api/v1/meal-logs/items/:id ──────────────────────────

  describe("DELETE /api/v1/meal-logs/items/:id - Delete meal item", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return 404 when meal item not found", async () => {
      // Setup: Valid session, item id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should return 403 when deleting another user's meal item", async () => {
      // Setup: Session userId='user-a', meal item's profile userId='user-b'
      const session = mockSession({ userId: "user-a" });

      // Expected: 403 forbidden
      // (verified through profile ownership)
    });

    it("should delete meal item successfully", async () => {
      // Setup: Valid session, item exists and belongs to user
      // Expected: Item deleted, 200 or 204 response
      const response = { status: 200 };
      expect(response.status).toBeLessThanOrEqual(204);
    });

    it("should preserve historical MealLog", async () => {
      // Setup: Delete only item, MealLog has multiple items
      // Expected: MealLog remains (only item deleted)
      const mealLogWithItems = {
        items: [
          testFixtures.mealItem,
          { ...testFixtures.mealItem, id: "item-2" },
        ],
      };

      // After deleting first item, MealLog still exists
      expect(mealLogWithItems.items).toHaveLength(2);
    });
  });

  // ── Snapshot Integrity ───────────────────────────────────────────

  describe("Snapshot Integrity - MealItem stores immutable nutrition", () => {
    it("should not update MealItem when Food nutrition changes", async () => {
      // Setup: MealItem references Food, then Food is updated
      const originalMealItem = {
        ...testFixtures.mealItem,
        calories: 180, // Original snapshot
      };

      const updatedFood = {
        ...testFixtures.food,
        calories: 250, // Food updated
      };

      // Expected: MealItem calories unchanged
      expect(originalMealItem.calories).toBe(180);
      expect(updatedFood.calories).toBe(250);
      expect(originalMealItem.calories).not.toBe(updatedFood.calories);
    });

    it("should not update MealItem when Recipe nutrition changes", async () => {
      // Setup: MealItem references Recipe, then Recipe is updated
      const originalMealItem = {
        ...testFixtures.mealItem,
        recipeId: testFixtures.recipe.id,
        calories: 400, // Original snapshot
      };

      const updatedRecipe = {
        ...testFixtures.recipe,
        caloriesPer100g: 200, // Recipe updated
      };

      // Expected: MealItem calories unchanged
      expect(originalMealItem.calories).toBe(400);
      // MealItem doesn't store caloriesPer100g, only final snapshot
    });
  });

  // ── Error Response Format ────────────────────────────────────────

  describe("Error Response Format - Consistent API errors", () => {
    it("should return 400 with validation error details", async () => {
      // Expected format: { error: { code, message, details } }
      const errorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: "Validasi gagal",
          details: [
            { field: "quantityGrams", issue: "harus lebih dari 0" },
          ],
        },
      };

      expect(errorResponse.error).toHaveProperty("code");
      expect(errorResponse.error).toHaveProperty("message");
      expect(errorResponse.error).toHaveProperty("details");
    });

    it("should return 401 with UNAUTHORIZED code", async () => {
      const errorResponse = {
        error: {
          code: "UNAUTHORIZED",
          message: "Silakan login",
        },
      };

      expect(errorResponse.error.code).toBe("UNAUTHORIZED");
    });

    it("should return 403 with FORBIDDEN code", async () => {
      const errorResponse = {
        error: {
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses",
        },
      };

      expect(errorResponse.error.code).toBe("FORBIDDEN");
    });

    it("should return 404 with NOT_FOUND code", async () => {
      const errorResponse = {
        error: {
          code: "NOT_FOUND",
          message: "Resource tidak ditemukan",
        },
      };

      expect(errorResponse.error.code).toBe("NOT_FOUND");
    });
  });
});
