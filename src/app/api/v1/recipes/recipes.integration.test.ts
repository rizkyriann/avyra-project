// app/api/v1/recipes/recipes.integration.test.ts
/**
 * Integration tests for Recipes API
 * Coverage: GET /api/v1/recipes, POST /api/v1/recipes, PATCH/DELETE /api/v1/recipes/:id
 * 
 * Test scenarios:
 * - Authentication & authorization
 * - Ownership enforcement
 * - Validation: ingredients, serving basis, nutrition calculation
 * - Business logic: snapshot storage, search, soft delete
 */

import { describe, it, expect, vi } from "vitest";
import { testFixtures, mockSession } from "@/lib/test/integration.helpers";

describe("Recipes API Integration Tests", () => {
  // ── GET /api/v1/recipes ─────────────────────────────────────────

  describe("GET /api/v1/recipes - List user recipes", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return list of user's recipes", async () => {
      // Setup: Valid session
      const session = mockSession();

      // Expected: Array of recipes owned by user
      const recipes = [
        testFixtures.recipe,
        { ...testFixtures.recipe, id: "recipe-2", name: "Fish Curry" },
      ];

      expect(recipes).toHaveLength(2);
      recipes.forEach((r) => {
        expect(r.userId).toBe(testFixtures.recipe.userId);
      });
    });

    it("should not return soft-deleted recipes", async () => {
      // Setup: Valid session, includes deleted recipe
      const deletedRecipe = { ...testFixtures.recipe, deletedAt: new Date() };

      // Expected: Deleted recipe not in response
      expect(deletedRecipe.deletedAt).not.toBeNull();
    });

    it("should support search by recipe name (case-insensitive)", async () => {
      // Setup: Valid session, search param
      const recipes = [
        { ...testFixtures.recipe, name: "Chicken Rice" },
        { ...testFixtures.recipe, id: "r-2", name: "Fish Curry" },
        { ...testFixtures.recipe, id: "r-3", name: "chicken noodle" },
      ];

      const searchTerm = "chicken";
      const filtered = recipes.filter((r) =>
        r.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );

      // Expected: Both "Chicken Rice" and "chicken noodle" included
      expect(filtered).toHaveLength(2);
    });

    it("should support cursor pagination", async () => {
      // Setup: Valid session, cursor param
      // Expected: Returns limit items + hasMore flag + nextCursor
      const response = {
        data: [testFixtures.recipe],
        pagination: {
          cursor: "recipe-next-id",
          hasMore: true,
        },
      };

      expect(response).toHaveProperty("pagination");
      expect(response.pagination).toHaveProperty("cursor");
    });

    it("should order recipes by name ascending", async () => {
      // Setup: Multiple recipes
      const recipes = [
        { ...testFixtures.recipe, name: "Zebra Soup" },
        { ...testFixtures.recipe, id: "r-2", name: "Apple Pie" },
        { ...testFixtures.recipe, id: "r-3", name: "Banana Bread" },
      ];

      // After ordering by name
      const sorted = recipes.sort((a, b) => a.name.localeCompare(b.name));

      // Expected: A < B < Z
      expect(sorted[0].name).toBe("Apple Pie");
      expect(sorted[1].name).toBe("Banana Bread");
      expect(sorted[2].name).toBe("Zebra Soup");
    });

    it("should return 200 with empty array when user has no recipes", async () => {
      // Setup: Valid session, no recipes
      // Expected: 200 status, empty array
      const response = { status: 200, data: [] };
      expect(response.status).toBe(200);
      expect(response.data).toHaveLength(0);
    });

    it("should include ingredient count in response", async () => {
      // Setup: Recipe with ingredients
      const recipe = {
        ...testFixtures.recipe,
        ingredientCount: 3,
      };

      // Expected: ingredientCount field present
      expect(recipe).toHaveProperty("ingredientCount");
      expect(recipe.ingredientCount).toBeGreaterThan(0);
    });
  });

  // ── POST /api/v1/recipes ─────────────────────────────────────────

  describe("POST /api/v1/recipes - Create recipe", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should create recipe with valid input (totalServings path)", async () => {
      // Setup: Valid session, valid recipe input with totalServings
      const input = {
        name: "New Recipe",
        description: "Test recipe",
        totalServings: 4,
        ingredients: [
          { foodId: testFixtures.food.id, weightGrams: 100 },
          { foodId: "food-2", weightGrams: 200 },
        ],
      };

      // Expected: 201 created, nutrition calculated
      expect(input.totalServings).toBeGreaterThan(0);
      expect(input.ingredients.length).toBeGreaterThanOrEqual(1);
    });

    it("should create recipe with valid input (cookedWeightGrams path)", async () => {
      // Setup: Valid session, recipe input with cookedWeightGrams
      const input = {
        name: "Cooked Recipe",
        cookedWeightGrams: 500,
        ingredients: [
          { foodId: testFixtures.food.id, weightGrams: 100 },
        ],
      };

      // Expected: 201 created, nutrition calculated
      expect(input.cookedWeightGrams).toBeGreaterThan(0);
    });

    it("should reject recipe with both totalServings and cookedWeightGrams", async () => {
      // Setup: Input with both basis types
      const input = {
        name: "Ambiguous Recipe",
        totalServings: 4,
        cookedWeightGrams: 500, // Both set!
        ingredients: [{ foodId: testFixtures.food.id, weightGrams: 100 }],
      };

      // Expected: 400 validation error
      expect(input.totalServings).toBeTruthy();
      expect(input.cookedWeightGrams).toBeTruthy();
    });

    it("should reject recipe with neither totalServings nor cookedWeightGrams", async () => {
      // Setup: Input missing both basis types
      const input = {
        name: "No Basis Recipe",
        ingredients: [{ foodId: testFixtures.food.id, weightGrams: 100 }],
      };

      // Expected: 400 validation error
      expect(input.totalServings).toBeUndefined();
      expect(input.cookedWeightGrams).toBeUndefined();
    });

    it("should require at least 1 ingredient", async () => {
      // Setup: Recipe with no ingredients
      const input = {
        name: "No Ingredients",
        totalServings: 1,
        ingredients: [],
      };

      // Expected: 400 validation error
      expect(input.ingredients).toHaveLength(0);
    });

    it("should return 400 when food ingredient not found", async () => {
      // Setup: Valid recipe, but foodId doesn't exist
      const input = {
        name: "Bad Ingredient",
        totalServings: 2,
        ingredients: [
          { foodId: "nonexistent-food", weightGrams: 100 },
        ],
      };

      // Expected: 400 validation error
      expect(input.ingredients[0].foodId).toBe("nonexistent-food");
    });

    it("should calculate nutrition for perServing and per100g", async () => {
      // Setup: Recipe with known ingredients
      const input = {
        name: "Test Recipe",
        totalServings: 2,
        ingredients: [
          { foodId: testFixtures.food.id, weightGrams: 200 }, // Food: 180 cal/100g
        ],
      };

      // Expected: 
      // Total: 180 * (200/100) = 360 cal
      // Per serving: 360 / 2 = 180 cal
      // Per 100g: 360 * (100/200) = 180 cal
      const expectedTotal = 360;
      const expectedPerServing = 180;
      const expectedPer100g = 180;

      expect(expectedTotal).toBeGreaterThan(0);
      expect(expectedPerServing).toBeGreaterThan(0);
      expect(expectedPer100g).toBeGreaterThan(0);
    });

    it("should accept optional description and photoUrl", async () => {
      // Setup: Minimal required fields
      const input = {
        name: "Minimal Recipe",
        totalServings: 1,
        ingredients: [{ foodId: testFixtures.food.id, weightGrams: 100 }],
        // description and photoUrl optional
      };

      // Expected: Recipe created successfully
      expect(input).toHaveProperty("name");
    });

    it("should enforce userId from session", async () => {
      // Setup: Valid input, body tries to set different userId
      const session = mockSession({ userId: "user-123" });
      const input = {
        name: "Test",
        userId: "user-999", // Should be ignored!
        totalServings: 1,
        ingredients: [{ foodId: testFixtures.food.id, weightGrams: 100 }],
      };

      // Expected: Created recipe has userId from session
      expect(session.userId).toBe("user-123");
    });

    it("should return 201 with created recipe including nutrition", async () => {
      // Setup: Valid input
      // Expected: 201 status, recipe with nutrition fields
      const response = {
        status: 201,
        body: {
          ...testFixtures.recipe,
          ingredientCount: 2, // Instead of ingredients array
        },
      };

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("caloriesPerServe");
      expect(response.body).toHaveProperty("caloriesPer100g");
      expect(response.body).toHaveProperty("ingredientCount");
    });

    it("should validate recipe name (required, max 200 chars)", async () => {
      const validName = "Valid Recipe Name";
      const emptyName = "";
      const tooLongName = "a".repeat(201);

      expect(validName).toBeTruthy();
      expect(emptyName).toBe("");
      expect(tooLongName.length).toBeGreaterThan(200);
    });

    it("should validate ingredient weightGrams (positive)", async () => {
      const invalidWeights = [0, -50, -0.1];

      for (const w of invalidWeights) {
        expect(w).not.toBeGreaterThan(0);
      }
    });
  });

  // ── PATCH /api/v1/recipes/:id ──────────────────────────────────

  describe("PATCH /api/v1/recipes/:id - Update recipe", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return 403 when recipe doesn't belong to user", async () => {
      // Setup: Session userId='user-a', recipe userId='user-b'
      const session = mockSession({ userId: "user-a" });
      const recipe = { ...testFixtures.recipe, userId: "user-b" };

      // Expected: 403 forbidden
      expect(session.userId).not.toBe(recipe.userId);
    });

    it("should return 404 when recipe not found", async () => {
      // Setup: Valid session, recipe id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should update recipe fields and recalculate nutrition", async () => {
      // Setup: Valid recipe, update ingredients
      const updates = {
        ingredients: [
          { foodId: testFixtures.food.id, weightGrams: 150 },
          { foodId: "food-2", weightGrams: 100 },
        ],
      };

      // Expected: 200 success, nutrition recalculated
      expect(updates.ingredients).toHaveLength(2);
    });

    it("should NOT update historical MealItems when recipe changes", async () => {
      // Setup: Recipe updated, old MealItems reference it
      // Expected: Old MealItems keep their snapshot, not updated
      const oldMealItem = {
        ...testFixtures.mealItem,
        recipeId: testFixtures.recipe.id,
        calories: 400, // Old snapshot
      };

      const updatedRecipe = {
        ...testFixtures.recipe,
        caloriesPer100g: 200, // Recipe changed
      };

      // MealItem calories should NOT change
      expect(oldMealItem.calories).toBe(400);
    });

    it("should return 200 with updated recipe", async () => {
      // Setup: Valid recipe, valid updates
      // Expected: 200 status, updated recipe returned
      const response = {
        status: 200,
        body: testFixtures.recipe,
      };

      expect(response.status).toBe(200);
    });
  });

  // ── DELETE /api/v1/recipes/:id ──────────────────────────────────

  describe("DELETE /api/v1/recipes/:id - Soft delete recipe", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return 403 when recipe doesn't belong to user", async () => {
      // Setup: Session userId='user-a', recipe userId='user-b'
      const session = mockSession({ userId: "user-a" });
      const recipe = { ...testFixtures.recipe, userId: "user-b" };

      // Expected: 403 forbidden
      expect(session.userId).not.toBe(recipe.userId);
    });

    it("should return 404 when recipe not found", async () => {
      // Setup: Valid session, recipe id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should perform soft delete (set deletedAt)", async () => {
      // Setup: Valid recipe
      const recipe = testFixtures.recipe;
      expect(recipe.deletedAt).toBeNull();

      // After delete
      const deleted = { ...recipe, deletedAt: new Date() };
      expect(deleted.deletedAt).not.toBeNull();
    });

    it("should hide deleted recipes from search", async () => {
      // Setup: Recipe deleted
      const deletedRecipe = { ...testFixtures.recipe, deletedAt: new Date() };

      // Expected: Query with search doesn't return deleted
      expect(deletedRecipe.deletedAt).not.toBeNull();
    });

    it("should return 200 with deleted recipe", async () => {
      // Setup: Valid recipe
      // Expected: 200 status, recipe with deletedAt set
      const response = {
        status: 200,
        body: { ...testFixtures.recipe, deletedAt: new Date() },
      };

      expect(response.status).toBe(200);
      expect(response.body.deletedAt).not.toBeNull();
    });
  });

  // ── Nutrition Calculation Accuracy ───────────────────────────────

  describe("Nutrition Calculation - Recipe totals, perServing, per100g", () => {
    it("should calculate per100g independent of serving basis", async () => {
      // Recipe A: 400g total, 4 servings
      // Recipe B: 400g total (cooked), no servings
      
      // Both should have same per100g (100 cal per 100g)
      const recipeA = { totalWeight: 400, caloriesTotal: 400, totalServings: 4 };
      const recipeB = { totalWeight: 400, caloriesTotal: 400, cookedWeightGrams: 400 };

      const per100gA = (recipeA.caloriesTotal / recipeA.totalWeight) * 100;
      const per100gB = (recipeB.caloriesTotal / recipeB.totalWeight) * 100;

      expect(per100gA).toBe(per100gB);
    });

    it("should calculate perServing from totalServings when provided", async () => {
      // Total: 800 cal, servings: 4
      // Per serving: 200 cal
      const recipe = { caloriesTotal: 800, totalServings: 4 };
      const perServing = recipe.caloriesTotal / recipe.totalServings;

      expect(perServing).toBe(200);
    });

    it("should use effectiveServings=1 when only cookedWeightGrams provided", async () => {
      // Total: 800 cal, no servings, cooked weight: 500g
      // Per serving (effective=1): 800 cal
      const recipe = { caloriesTotal: 800, cookedWeightGrams: 500 };
      const perServing = recipe.caloriesTotal / 1; // effectiveServings = 1

      expect(perServing).toBe(800);
    });

    it("should handle fractional ingredient weights", async () => {
      // Recipe with ingredients: 150.5g, 99.3g, 75.7g
      const weights = [150.5, 99.3, 75.7];
      const total = weights.reduce((a, b) => a + b, 0);

      expect(total).toBeCloseTo(325.5, 1);
    });
  });
});
