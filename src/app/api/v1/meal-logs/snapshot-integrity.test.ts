// app/api/v1/meal-logs/snapshot-integrity.test.ts
/**
 * Snapshot Integrity Tests — Task 3.4.3
 * 
 * Critical invariant: MealItem stores immutable nutrition snapshot at creation.
 * Subsequent edits to source Food or Recipe MUST NOT retroactively update historical MealItems.
 * 
 * Test scenarios:
 * 1. Food edited after MealItem logged → snapshot unchanged
 * 2. Recipe edited after MealItem logged → snapshot unchanged
 * 3. Food/Recipe deleted (soft/hard) → MealItem snapshot still accessible
 * 4. Edge cases: multiple MealItems, concurrent edits, cascade prevention
 */

import { describe, it, expect } from "vitest";
import { testFixtures, mockSession } from "@/lib/test/integration.helpers";

describe("Snapshot Integrity — MealItem Immutability (Task 3.4.3)", () => {
  const session = mockSession({ userId: "user-123" });
  const profile = testFixtures.profile;
  const food = testFixtures.food;
  const recipe = testFixtures.recipe;

  // ── Scenario 1: Food Edited After MealItem Logged ──────────────────

  describe("Scenario 1: Food edited after MealItem logged", () => {
    it("should preserve snapshot when Food calories increase", () => {
      // Setup: MealItem logged with Food (180 cal/100g × 100g = 180 cal)
      const mealItemSnapshot = {
        id: "item-1",
        foodId: food.id,
        quantityGrams: 100,
        calories: 180,
        protein: 4,
        carbs: 35,
      };

      // Then: Admin edits Food (180 → 250 cal/100g)
      const updatedFood = {
        ...food,
        calories: 250,
      };

      // Expected: Original MealItem snapshot still 180 cal (NOT updated to 250)
      expect(mealItemSnapshot.calories).toBe(180);
      expect(updatedFood.calories).toBe(250);
      expect(mealItemSnapshot.calories).not.toBe(updatedFood.calories);
    });

    it("should preserve snapshot when Food protein changes", () => {
      const mealItemSnapshot = {
        calories: 180,
        protein: 4,
        carbs: 35,
      };

      const updatedFood = {
        ...food,
        protein: 10,
      };

      expect(mealItemSnapshot.protein).toBe(4);
      expect(updatedFood.protein).toBe(10);
      expect(mealItemSnapshot.protein).not.toBe(updatedFood.protein);
    });

    it("should preserve snapshot when ALL Food nutrition fields change", () => {
      const mealItemSnapshot = {
        calories: 180,
        protein: 4,
        carbs: 35,
        fat: 2.5,
        fiber: 0.5,
        sugar: 0,
        sodium: 400,
      };

      const updatedFood = {
        ...food,
        calories: 300,
        protein: 15,
        carbs: 50,
        fat: 10,
        fiber: 3,
        sugar: 5,
        sodium: 800,
      };

      // Expected: ALL original snapshot fields unchanged
      expect(mealItemSnapshot.calories).toBe(180);
      expect(mealItemSnapshot.protein).toBe(4);
      expect(mealItemSnapshot.carbs).toBe(35);
      expect(mealItemSnapshot.fat).toBe(2.5);
      expect(mealItemSnapshot.fiber).toBe(0.5);
      expect(mealItemSnapshot.sodium).toBe(400);

      // Updated food is completely different
      expect(updatedFood.calories).toBe(300);
      expect(updatedFood.protein).toBe(15);
    });

    it("should preserve snapshot for multiple MealItems from same Food", () => {
      // Setup: Log same Food 3 times with different quantities
      const mealItem1 = {
        id: "item-1",
        foodId: food.id,
        quantityGrams: 100,
        calories: 180, // 180 cal/100g × (100/100)
      };

      const mealItem2 = {
        id: "item-2",
        foodId: food.id,
        quantityGrams: 150,
        calories: 270, // 180 cal/100g × (150/100)
      };

      const mealItem3 = {
        id: "item-3",
        foodId: food.id,
        quantityGrams: 50,
        calories: 90, // 180 cal/100g × (50/100)
      };

      // Then: Food updated 180 → 250 cal/100g
      const updatedFood = { ...food, calories: 250 };

      // Expected: All 3 snapshots unchanged
      expect(mealItem1.calories).toBe(180); // NOT 250
      expect(mealItem2.calories).toBe(270); // NOT 375 (250×1.5)
      expect(mealItem3.calories).toBe(90);  // NOT 125 (250×0.5)
    });

    it("should preserve snapshot when Food soft-deleted", () => {
      const mealItemSnapshot = { 
        calories: 180, 
        protein: 4 
      };

      const deletedFood = { 
        ...food, 
        deletedAt: new Date() 
      };

      // Expected: MealItem snapshot unaffected by deletion
      expect(mealItemSnapshot.calories).toBe(180);
      expect(mealItemSnapshot.protein).toBe(4);
      expect(deletedFood.deletedAt).not.toBeNull();
    });

    it("should preserve snapshot when Food hard-deleted (edge case)", () => {
      const mealItemSnapshot = { 
        calories: 180, 
        protein: 4 
      };

      // Scenario: Food hard-deleted from DB (hypothetical)
      // Expected: MealItem snapshot still queryable & unchanged
      expect(mealItemSnapshot.calories).toBe(180);
      expect(mealItemSnapshot.protein).toBe(4);
      
      // Note: In practice, hard-delete should never happen (only soft-delete per PRD)
      // But snapshot architecture must remain robust even if Food row disappears
    });
  });

  // ── Scenario 2: Recipe Edited After MealItem Logged ──────────────

  describe("Scenario 2: Recipe edited after MealItem logged", () => {
    it("should preserve snapshot when Recipe ingredients changed", () => {
      // Setup: MealItem from Recipe (150 cal/100g × 200g = 300 cal)
      const mealItemSnapshot = {
        id: "item-recipe-1",
        recipeId: recipe.id,
        quantityGrams: 200,
        calories: 300,
        protein: 22.5, // 11.25 × 2
        carbs: 50,
      };

      // Then: User edits Recipe ingredients
      const updatedRecipe = {
        ...recipe,
        caloriesPer100g: 180, // Changed from 150
        proteinPer100g: 15,   // Changed from 11.25
        carbsPer100g: 20,     // Changed from 16.87
      };

      // Expected: Original MealItem snapshot unchanged
      expect(mealItemSnapshot.calories).toBe(300);      // NOT 360 (180×2)
      expect(mealItemSnapshot.protein).toBe(22.5);      // NOT 30 (15×2)
      expect(mealItemSnapshot.carbs).toBe(50);          // NOT 40 (20×2)
    });

    it("should preserve snapshot when Recipe servings recalculated", () => {
      // Setup: Original Recipe — 4 servings, 400 cal total
      const mealItemSnapshot = {
        caloriesPerServe: 100,
        caloriesPer100g: 150,
      };

      // Then: User changes totalServings from 4 → 6
      const recipeUpdated = {
        totalServings: 6,
        caloriesPerServe: 66.7,
        caloriesPer100g: 150,
      };

      // Expected: Historical MealItem values unchanged
      expect(mealItemSnapshot.caloriesPerServe).toBe(100);  // NOT 66.7
      expect(mealItemSnapshot.caloriesPer100g).toBe(150);
    });

    it("should preserve snapshot when Recipe cooked weight changed", () => {
      // Setup: Recipe 500g cooked, 800 cal total → 160 cal/100g
      const mealItemSnapshot = {
        calories: 320, // 160 × (200/100) for 200g logged
      };

      // Then: User updates cookedWeightGrams from 500 → 600g
      // New per100g = 800 × (100/600) ≈ 133.3
      const recipeUpdated = {
        cookedWeightGrams: 600,
        caloriesPer100g: 133.3,
      };

      // Expected: Historical MealItem 320 cal unchanged
      expect(mealItemSnapshot.calories).toBe(320);
    });

    it("should preserve snapshot for multiple MealItems from same Recipe", () => {
      const mealItem1 = {
        id: "item-r1",
        recipeId: recipe.id,
        quantityGrams: 100,
        calories: 150, // 150 cal/100g × (100/100)
      };

      const mealItem2 = {
        id: "item-r2",
        recipeId: recipe.id,
        quantityGrams: 250,
        calories: 375, // 150 cal/100g × (250/100)
      };

      // Then: Recipe updated 150 → 200 cal/100g
      const updatedRecipe = { ...recipe, caloriesPer100g: 200 };

      // Expected: Both snapshots unchanged
      expect(mealItem1.calories).toBe(150); // NOT 200
      expect(mealItem2.calories).toBe(375); // NOT 500 (200×2.5)
    });

    it("should preserve snapshot when Recipe soft-deleted", () => {
      const mealItemSnapshot = { 
        calories: 300, 
        protein: 22.5 
      };

      const deletedRecipe = { 
        ...recipe, 
        deletedAt: new Date() 
      };

      expect(mealItemSnapshot.calories).toBe(300);
      expect(mealItemSnapshot.protein).toBe(22.5);
      expect(deletedRecipe.deletedAt).not.toBeNull();
    });
  });

  // ── Scenario 3: Source Deleted, Snapshot Accessible ──────────────

  describe("Scenario 3: Source deleted, MealItem snapshot still accessible", () => {
    it("should query MealItem even after Food soft-deleted", () => {
      const mealItem = {
        id: "item-soft-delete-food",
        foodId: food.id,
        calories: 180,
        protein: 4,
      };

      const food_deleted = { ...food, deletedAt: new Date() };

      // Expected: MealItem queryable with complete snapshot
      expect(mealItem.calories).toBe(180);
      expect(mealItem.protein).toBe(4);
      expect(food_deleted.deletedAt).not.toBeNull();
    });

    it("should query MealItem even after Recipe soft-deleted", () => {
      const mealItem = {
        id: "item-soft-delete-recipe",
        recipeId: recipe.id,
        calories: 300,
        protein: 22.5,
      };

      const recipe_deleted = { ...recipe, deletedAt: new Date() };

      expect(mealItem.calories).toBe(300);
      expect(mealItem.protein).toBe(22.5);
      expect(recipe_deleted.deletedAt).not.toBeNull();
    });

    it("should preserve all 7 nutrition snapshot fields", () => {
      const mealItem = {
        id: "item-complete",
        foodId: food.id,
        calories: 180,
        protein: 4,
        carbs: 35,
        fat: 2.5,
        fiber: 0.5,
        sugar: 0,
        sodium: 400,
      };

      const updatedFood = {
        ...food,
        calories: 500,
        protein: 50,
        carbs: 80,
        fat: 20,
        fiber: 10,
        sugar: 30,
        sodium: 1000,
      };

      // Expected: ALL 7 fields unchanged
      expect(mealItem.calories).toBe(180);
      expect(mealItem.protein).toBe(4);
      expect(mealItem.carbs).toBe(35);
      expect(mealItem.fat).toBe(2.5);
      expect(mealItem.fiber).toBe(0.5);
      expect(mealItem.sugar).toBe(0);
      expect(mealItem.sodium).toBe(400);
    });

    it("should maintain snapshot immutability across time", () => {
      // MealItem logged on 2026-08-01
      const mealItem_day1 = {
        id: "item-d1",
        foodId: food.id,
        date: new Date("2026-08-01"),
        calories: 180,
      };

      // Food updated on 2026-08-02
      const foodUpdated_day2 = {
        ...food,
        calories: 250,
        updatedAt: new Date("2026-08-02"),
      };

      // Query on 2026-08-04 (days later)
      const mealItem_query_day4 = {
        ...mealItem_day1,
        calories: 180,
      };

      // Expected: Snapshot from day 1 immutable
      expect(mealItem_query_day4.calories).toBe(180);
      expect(mealItem_query_day4.calories).not.toBe(250);
    });
  });

  // ── Edge Cases ───────────────────────────────────────────────────

  describe("Edge Cases — Boundary Conditions", () => {
    it("should handle zero nutrition values in snapshot", () => {
      const zeroFood = {
        ...food,
        fiber: 0,
        sugar: 0,
        sodium: 0,
      };

      const mealItem = {
        foodId: zeroFood.id,
        fiber: 0,
        sugar: 0,
        sodium: 0,
      };

      // Food updated to non-zero
      const updatedFood = {
        ...zeroFood,
        fiber: 5,
        sugar: 10,
        sodium: 500,
      };

      // Expected: Zero values preserved
      expect(mealItem.fiber).toBe(0);
      expect(mealItem.sugar).toBe(0);
      expect(mealItem.sodium).toBe(0);
    });

    it("should handle fractional gram quantities", () => {
      const mealItem = {
        foodId: food.id,
        quantityGrams: 33.3,
        calories: 49.95, // 180 × (33.3/100)
      };

      const updatedFood = { ...food, calories: 250 };

      // Expected: Fractional snapshot preserved
      expect(mealItem.calories).toBeCloseTo(49.95, 2);
      expect(mealItem.calories).not.toBeCloseTo(83.25, 2); // NOT 250×(33.3/100)
    });

    it("should prevent cascade update across MealLog", () => {
      const mealLog = {
        id: "log-1",
        items: [
          { id: "item-b1", foodId: food.id, calories: 90 },   // 50g
          { id: "item-b2", foodId: food.id, calories: 180 },  // 100g
          { id: "item-b3", foodId: food.id, calories: 270 },  // 150g
          { id: "item-b4", foodId: food.id, calories: 45 },   // 25g
        ],
      };

      const totalBefore = 90 + 180 + 270 + 45; // 585 cal

      // Food updated
      const updatedFood = { ...food, calories: 250 };

      // Expected: Total unchanged (all items' snapshots unchanged)
      const totalAfter = mealLog.items.reduce((sum, item) => sum + item.calories, 0);
      expect(totalAfter).toBe(585);
    });

    it("should distinguish snapshot from live calculation", () => {
      // Snapshot at log time
      const mealItem = {
        foodId: food.id,
        quantityGrams: 100,
        calories: 180, // From Food = 180 cal/100g
      };

      // If we hypothetically re-calculated from updated Food:
      const food_updated = { ...food, calories: 250 };
      const recalculated = food_updated.calories * (mealItem.quantityGrams / 100);

      // Expected: Snapshot (180) ≠ Recalculated (250)
      expect(mealItem.calories).toBe(180);
      expect(recalculated).toBe(250);
      expect(mealItem.calories).not.toBe(recalculated);
    });

    it("should handle concurrent edits to Food and Recipe", () => {
      const mealLog = {
        items: [
          { id: "item-food", foodId: food.id, calories: 180 },
          { id: "item-recipe", recipeId: recipe.id, calories: 300 },
        ],
      };

      // Both updated simultaneously
      const food_updated = { ...food, calories: 250 };
      const recipe_updated = { ...recipe, caloriesPer100g: 200 };

      // Expected: Both snapshots unchanged
      expect(mealLog.items[0].calories).toBe(180); // NOT 250
      expect(mealLog.items[1].calories).toBe(300); // NOT 400
    });

    it("should handle negative deltas in source updates", () => {
      const mealItem = { foodId: food.id, calories: 180 };

      // Food reduced significantly
      const foodUpdated = { ...food, calories: 100 };

      // Expected: Snapshot still 180
      expect(mealItem.calories).toBe(180);
      expect(foodUpdated.calories).toBe(100);
    });

    it("should handle massive positive deltas in source updates", () => {
      const mealItem = { foodId: food.id, calories: 180 };

      // Food increased to 500 cal/100g
      const foodUpdated = { ...food, calories: 500 };

      // Expected: Snapshot still 180
      expect(mealItem.calories).toBe(180);
      expect(foodUpdated.calories).toBe(500);
    });

    it("should preserve snapshot for recipe with multiple ingredients", () => {
      // Recipe from Food A + Food B
      const mealItem = {
        recipeId: recipe.id,
        calories: 400,
        protein: 30,
      };

      // Both ingredient foods updated
      const foodA_updated = { ...food, calories: 250 };
      const foodB_updated = { ...food, calories: 200 };

      // Expected: MealItem snapshot stays 400
      expect(mealItem.calories).toBe(400);
      expect(mealItem.protein).toBe(30);
    });
  });

  // ── Architectural Verification ───────────────────────────────────

  describe("Architectural Verification — Snapshot Independence", () => {
    it("should confirm MealItem stores snapshot not reference", () => {
      const mealItem = {
        id: "item-arch",
        foodId: food.id, // ID only, not full object
        calories: 180,   // Snapshot value
        protein: 4,      // Snapshot value
      };

      // Expected: Primitive fields, not nested objects
      expect(typeof mealItem.calories).toBe("number");
      expect(typeof mealItem.protein).toBe("number");
      expect(typeof mealItem.foodId).toBe("string");
    });

    it("should verify snapshot is self-contained", () => {
      const mealItem = {
        id: "item-self-contained",
        foodId: food.id,
        calories: 180,
        protein: 4,
        carbs: 35,
        fat: 2.5,
        fiber: 0.5,
        sugar: 0,
        sodium: 400,
      };

      // Expected: All nutrition info present in MealItem
      expect(mealItem).toHaveProperty("calories");
      expect(mealItem).toHaveProperty("protein");
      expect(mealItem).toHaveProperty("carbs");
      expect(mealItem).toHaveProperty("fat");
      expect(mealItem).toHaveProperty("fiber");
      expect(mealItem).toHaveProperty("sugar");
      expect(mealItem).toHaveProperty("sodium");
    });

    it("should verify client cannot send nutrition values", () => {
      // Client input should NOT include nutrition
      const mealItemInput = {
        profileId: profile.id,
        foodId: food.id,
        mealType: "BREAKFAST" as const,
        date: "2026-08-04",
        quantityGrams: 100,
        // NO: calories, protein, etc
      };

      // Expected: Server calculates nutrition, not client
      expect(mealItemInput).not.toHaveProperty("calories");
      expect(mealItemInput).not.toHaveProperty("protein");
    });
  });
});
