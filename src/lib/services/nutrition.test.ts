// lib/services/nutrition.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import {
  calculateNutritionFromSource,
  convertServingQuantityToGrams,
  calculateRecipeIngredientsTotal,
  deriveRecipeNutrition,
  calculateRecipeNutrition,
  calculateMealItemNutrition,
  foodAsNutritionSource,
  recipeAsNutritionSource,
  NutritionCalculationError,
  type FoodNutritionInput,
  type RecipeNutritionPer100g,
  type RecipeIngredientCalcInput,
} from "./nutrition";

describe("Nutrition Service", () => {
  // ── Test Data ──────────────────────────────────────────────────
  const sampleFood: FoodNutritionInput = {
    servingWeight: 100,
    calories: 150,
    protein: 10,
    carbs: 20,
    fat: 5,
    fiber: 2,
    sugar: 5,
    sodium: 200,
  };

  const sampleRecipe: RecipeNutritionPer100g = {
    caloriesPer100g: 180,
    proteinPer100g: 12,
    carbsPer100g: 25,
    fatPer100g: 6,
    fiberPer100g: 3,
    sugarPer100g: 8,
    sodiumPer100g: 250,
  };

  // ── Test: calculateNutritionFromSource (Gram-based) ──────────────
  describe("calculateNutritionFromSource - gram-based calculation", () => {
    it("should calculate nutrition for 100 grams (serving size base)", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 100);

      expect(result.calories).toBe(150);
      expect(result.protein).toBe(10);
      expect(result.carbs).toBe(20);
      expect(result.fat).toBe(5);
      expect(result.fiber).toBe(2);
      expect(result.sugar).toBe(5);
      expect(result.sodium).toBe(200);
    });

    it("should scale nutrition for 50 grams (half serving)", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 50);

      expect(result.calories).toBe(75);
      expect(result.protein).toBe(5);
      expect(result.carbs).toBe(10);
      expect(result.fat).toBe(2.5);
      expect(result.fiber).toBe(1);
      expect(result.sugar).toBe(2.5);
      expect(result.sodium).toBe(100);
    });

    it("should scale nutrition for 250 grams (2.5x serving)", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 250);

      expect(result.calories).toBe(375);
      expect(result.protein).toBe(25);
      expect(result.carbs).toBe(50);
      expect(result.fat).toBe(12.5);
      expect(result.fiber).toBe(5);
      expect(result.sugar).toBe(12.5);
      expect(result.sodium).toBe(500);
    });

    it("should round to 2 decimal places", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 33); // Creates decimals

      expect(result.calories).toBe(49.5); // 150 * 33/100
      expect(result.protein).toBe(3.3);
      expect(result.carbs).toBe(6.6);
    });

    it("should throw error for zero quantity", () => {
      const source = foodAsNutritionSource(sampleFood);
      expect(() => calculateNutritionFromSource(source, 0)).toThrow(
        NutritionCalculationError,
      );
    });

    it("should throw error for negative quantity", () => {
      const source = foodAsNutritionSource(sampleFood);
      expect(() => calculateNutritionFromSource(source, -100)).toThrow(
        NutritionCalculationError,
      );
    });
  });

  // ── Test: convertServingQuantityToGrams ──────────────────────────
  describe("convertServingQuantityToGrams - serving to gram conversion", () => {
    it("should convert 1 serving to grams", () => {
      const result = convertServingQuantityToGrams(100, 1);
      expect(result).toBe(100); // servingWeight * servingCount
    });

    it("should convert 2 servings to grams", () => {
      const result = convertServingQuantityToGrams(100, 2);
      expect(result).toBe(200);
    });

    it("should convert 0.5 servings to grams", () => {
      const result = convertServingQuantityToGrams(100, 0.5);
      expect(result).toBe(50);
    });

    it("should handle different serving weights", () => {
      const result = convertServingQuantityToGrams(150, 2);
      expect(result).toBe(300);
    });

    it("should throw error for zero servings", () => {
      expect(() => convertServingQuantityToGrams(100, 0)).toThrow(
        NutritionCalculationError,
      );
    });

    it("should throw error for negative servings", () => {
      expect(() => convertServingQuantityToGrams(100, -1)).toThrow(
        NutritionCalculationError,
      );
    });
  });

  // ── Test: Mappers (Food & Recipe) ──────────────────────────────
  describe("foodAsNutritionSource & recipeAsNutritionSource", () => {
    it("should map food to nutrition source (100g basis)", () => {
      const source = foodAsNutritionSource(sampleFood);

      expect(source.servingWeight).toBe(100);
      expect(source.calories).toBe(150);
      expect(source.protein).toBe(10);
    });

    it("should map recipe to nutrition source (100g basis)", () => {
      const source = recipeAsNutritionSource(sampleRecipe);

      expect(source.servingWeight).toBe(100);
      expect(source.calories).toBe(180);
      expect(source.protein).toBe(12);
      expect(source.fiber).toBeGreaterThan(0); // Recipe should have fiber
    });

    it("should throw error if food servingWeight is invalid", () => {
      const invalidFood = { ...sampleFood, servingWeight: 0 };
      expect(() => foodAsNutritionSource(invalidFood)).toThrow(
        NutritionCalculationError,
      );
    });
  });

  // ── Test: calculateRecipeIngredientsTotal ────────────────────────
  describe("calculateRecipeIngredientsTotal - ingredient aggregation", () => {
    const ingredient1: RecipeIngredientCalcInput = {
      food: sampleFood,
      weightGrams: 100,
    };

    const ingredient2: RecipeIngredientCalcInput = {
      food: { ...sampleFood, calories: 200, protein: 15 },
      weightGrams: 50,
    };

    it("should aggregate single ingredient", () => {
      const result = calculateRecipeIngredientsTotal([ingredient1]);

      expect(result.totals.calories).toBe(150); // 100g * 150 cal/100g
      expect(result.totals.protein).toBe(10);
      expect(result.totalIngredientWeightGrams).toBe(100);
    });

    it("should aggregate multiple ingredients", () => {
      const result = calculateRecipeIngredientsTotal([ingredient1, ingredient2]);

      // ingredient1: 100g → 150 cal, 10 protein
      // ingredient2: 50g → 100 cal (200*50/100), 7.5 protein (15*50/100)
      // total: 250 cal, 17.5 protein, 150g weight
      expect(result.totals.calories).toBe(250);
      expect(result.totals.protein).toBe(17.5);
      expect(result.totalIngredientWeightGrams).toBe(150);
    });

    it("should throw error for empty ingredients array", () => {
      expect(() => calculateRecipeIngredientsTotal([])).toThrow(
        new NutritionCalculationError("Resep harus punya minimal 1 ingredient"),
      );
    });

    it("should round nutrition values to 2 decimals", () => {
      const result = calculateRecipeIngredientsTotal([ingredient2]); // 50g

      expect(result.totals.calories).toBe(100); // 200 * 50/100
      expect(result.totals.protein).toBe(7.5); // 15 * 50/100
     });
   });

  // ── Test: deriveRecipeNutrition ──────────────────────────────────
  describe("deriveRecipeNutrition - recipe serving basis logic", () => {
    const totals = {
      calories: 800,
      protein: 60,
      carbs: 100,
      fat: 24,
      fiber: 8,
      sugar: 20,
      sodium: 1000,
    };

    it("should calculate per-serving nutrition from total servings", () => {
      const result = deriveRecipeNutrition(totals, 800, {
        totalServings: 4,
        cookedWeightGrams: null,
      });

      // 800g recipe → 4 servings → 200g per serving
      expect(result.effectiveServings).toBe(4);
      expect(result.totalWeightGrams).toBe(800);
      expect(result.perServing.calories).toBe(200); // 800/4
      expect(result.perServing.protein).toBe(15); // 60/4
      expect(result.per100g.calories).toBe(100); // 800*100/800
    });

    it("should calculate per-serving nutrition from cooked weight", () => {
      const result = deriveRecipeNutrition(totals, 1000, {
        totalServings: null,
        cookedWeightGrams: 500,
      });

      // Recipe cooked to 500g (from 1000g raw)
      // effectiveServings = 1, totalWeightGrams = 500
      expect(result.effectiveServings).toBe(1);
      expect(result.totalWeightGrams).toBe(500);
      expect(result.perServing.calories).toBe(800); // totals
      expect(result.per100g.calories).toBe(160); // 800*100/500
    });

    it("should throw error if both servings and cooked weight provided", () => {
      expect(() =>
        deriveRecipeNutrition(totals, 800, {
          totalServings: 4,
          cookedWeightGrams: 500,
        }),
      ).toThrow(NutritionCalculationError);
    });

    it("should throw error if neither servings nor cooked weight provided", () => {
      expect(() =>
        deriveRecipeNutrition(totals, 800, {
          totalServings: null,
          cookedWeightGrams: null,
        }),
      ).toThrow(NutritionCalculationError);
    });

    it("should throw error if servings is zero or negative", () => {
      expect(() =>
        deriveRecipeNutrition(totals, 800, {
          totalServings: 0,
          cookedWeightGrams: null,
        }),
      ).toThrow(NutritionCalculationError);
    });

    it("should calculate correct per-100g for 2 servings", () => {
      const result = deriveRecipeNutrition(totals, 600, {
        totalServings: 2,
        cookedWeightGrams: null,
      });

      // 600g → 2 servings, per-100g from 600g total
      expect(result.per100g.calories).toBe(
        Math.round((800 * 100) / 600 * 100) / 100,
      ); // ≈ 133.33 → 133.33
      expect(result.perServing.calories).toBe(400); // 800/2
    });
  });

  // ── Test: calculateRecipeNutrition (full pipeline) ────────────────
  describe("calculateRecipeNutrition - full recipe calculation", () => {
    const rice: FoodNutritionInput = {
      servingWeight: 100,
      calories: 130,
      protein: 2.7,
      carbs: 28,
      fat: 0.3,
      fiber: 0.4,
      sugar: 0.1,
      sodium: 15,
    };

    const chicken: FoodNutritionInput = {
      servingWeight: 100,
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
      fiber: 0,
      sugar: 0,
      sodium: 74,
    };

    it("should calculate nutrition for simple 2-ingredient recipe (4 servings)", () => {
      // 200g rice + 200g chicken = 400g total → 4 servings
      const ingredients: RecipeIngredientCalcInput[] = [
        { food: rice, weightGrams: 200 },
        { food: chicken, weightGrams: 200 },
      ];

      const result = calculateRecipeNutrition(ingredients, {
        totalServings: 4,
        cookedWeightGrams: null,
      });

      // Total: 260 + 330 = 590 cal, 33.7 + 62 = 95.7 protein, etc.
      expect(result.totals.calories).toBeCloseTo(590, 0);
      expect(result.perServing.calories).toBeCloseTo(147.5, 1); // 590/4
      expect(result.per100g.calories).toBeCloseTo(147.5, 1); // 590*100/400
    });

    it("should handle recipe with fractional ingredient weights", () => {
      const ingredients: RecipeIngredientCalcInput[] = [
        { food: rice, weightGrams: 150.5 },
        { food: chicken, weightGrams: 99.3 },
      ];

      expect(() =>
        calculateRecipeNutrition(ingredients, {
          totalServings: 2,
          cookedWeightGrams: null,
        }),
      ).not.toThrow();
    });
  });

  // ── Test: calculateMealItemNutrition (Dispatcher) ──────────────────
  describe("calculateMealItemNutrition - meal item dispatcher", () => {
    it("should dispatch FOOD sourceType correctly", () => {
      const result = calculateMealItemNutrition({
        sourceType: "FOOD",
        food: sampleFood,
        quantityGrams: 100,
      });

      expect(result.calories).toBe(150);
      expect(result.protein).toBe(10);
      expect(result.carbs).toBe(20);
    });

    it("should dispatch RECIPE sourceType correctly", () => {
      const result = calculateMealItemNutrition({
        sourceType: "RECIPE",
        recipe: sampleRecipe,
        quantityGrams: 200,
      });

      expect(result.calories).toBe(360); // 180 * 200/100
      expect(result.protein).toBe(24); // 12 * 200/100
      expect(result.carbs).toBe(50); // 25 * 200/100
    });

    it("should throw error for FOOD with zero quantity", () => {
      expect(() =>
        calculateMealItemNutrition({
          sourceType: "FOOD",
          food: sampleFood,
          quantityGrams: 0,
        }),
      ).toThrow(NutritionCalculationError);
    });

    it("should throw error for RECIPE with negative quantity", () => {
      expect(() =>
        calculateMealItemNutrition({
          sourceType: "RECIPE",
          recipe: sampleRecipe,
          quantityGrams: -50,
        }),
      ).toThrow(NutritionCalculationError);
    });

    it("should handle fractional grams in FOOD dispatch", () => {
      const result = calculateMealItemNutrition({
        sourceType: "FOOD",
        food: sampleFood,
        quantityGrams: 33,
      });

      expect(result.calories).toBe(49.5); // 150 * 33/100
      expect(result.protein).toBe(3.3); // 10 * 33/100
    });

    it("should handle fractional grams in RECIPE dispatch", () => {
      const result = calculateMealItemNutrition({
        sourceType: "RECIPE",
        recipe: sampleRecipe,
        quantityGrams: 66.5,
      });

      expect(result.calories).toBeCloseTo(119.7, 1); // 180 * 66.5/100
      expect(result.protein).toBeCloseTo(7.98, 1); // 12 * 66.5/100
    });
  });

  // ── Test: Edge Cases & Error Handling ────────────────────────────
  describe("Edge cases and error conditions", () => {
    it("should handle food with all nutrients at zero", () => {
      const zeroFood: FoodNutritionInput = {
        servingWeight: 100,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        sugar: 0,
        sodium: 0,
      };

      const source = foodAsNutritionSource(zeroFood);
      const result = calculateNutritionFromSource(source, 100);

      expect(result.calories).toBe(0);
      expect(result.protein).toBe(0);
    });

    it("should handle very small quantities (1 gram)", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 1);

      expect(result.calories).toBe(1.5); // 150 * 1/100
      expect(result.protein).toBe(0.1); // 10 * 1/100
    });

    it("should handle very large quantities (10kg)", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 10000);

      expect(result.calories).toBe(15000); // 150 * 10000/100
      expect(result.protein).toBe(1000); // 10 * 10000/100
    });

    it("should precision-round decimal results", () => {
      const source = foodAsNutritionSource(sampleFood);
      const result = calculateNutritionFromSource(source, 33); // Creates 2-decimal precision

      // All results should be 2 decimals max
      const decimalPlaces = (num: number) =>
        (num.toString().split(".")[1] || "").length;
      expect(decimalPlaces(result.calories)).toBeLessThanOrEqual(2);
      expect(decimalPlaces(result.protein)).toBeLessThanOrEqual(2);
    });
  });

  // ── Test: Real-world Scenarios ───────────────────────────────────
  describe("Real-world scenarios", () => {
    it("should calculate nutrition for typical meal (rice + chicken + vegetables)", () => {
      const rice: RecipeIngredientCalcInput = {
        food: {
          servingWeight: 100,
          calories: 130,
          protein: 2.7,
          carbs: 28,
          fat: 0.3,
          fiber: 0.4,
          sugar: 0.1,
          sodium: 15,
        },
        weightGrams: 150, // 1.5 cups rice
      };

      const chicken: RecipeIngredientCalcInput = {
        food: {
          servingWeight: 100,
          calories: 165,
          protein: 31,
          carbs: 0,
          fat: 3.6,
          fiber: 0,
          sugar: 0,
          sodium: 74,
        },
        weightGrams: 200, // 200g chicken breast
      };

      const result = calculateRecipeNutrition([rice, chicken], {
        totalServings: 3,
        cookedWeightGrams: null,
      });

      // Verify calculations are reasonable
      expect(result.totals.calories).toBeGreaterThan(500);
      expect(result.perServing.protein).toBeGreaterThan(10);
      expect(result.per100g.calories).toBeGreaterThan(100);
    });

    it("should match manual calculation for simple 1-ingredient recipe", () => {
      // 300g of 150 cal/100g food
      const ingredient: RecipeIngredientCalcInput = {
        food: sampleFood,
        weightGrams: 300,
      };

      const result = calculateRecipeNutrition([ingredient], {
        totalServings: 2,
        cookedWeightGrams: null,
      });

      // Manual: 300g * 150cal/100g = 450 cal total
      // Per serving: 450 / 2 = 225 cal
      // Per 100g: 450 * 100 / 300 = 150 cal
      expect(result.totals.calories).toBe(450);
      expect(result.perServing.calories).toBe(225);
      expect(result.per100g.calories).toBe(150);
    });
  });
});
