// lib/services/nutrition.manual-test.ts
/**
 * Manual unit tests untuk nutrition.ts
 * Run dengan: npx tsx src/lib/services/nutrition.manual-test.ts
 */

import {
  calculateNutritionFromSource,
  convertServingQuantityToGrams,
  calculateRecipeIngredientsTotal,
  deriveRecipeNutrition,
  foodAsNutritionSource,
  recipeAsNutritionSource,
  NutritionCalculationError,
  type FoodNutritionInput,
  type RecipeNutritionPer100g,
  type RecipeIngredientCalcInput,
} from "./nutrition";

// ── Test Helper ──────────────────────────────────────────────────
let passCount = 0;
let failCount = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    passCount++;
  } else {
    console.log(`  ❌ ${message}`);
    failCount++;
  }
}

function assertEqual(actual: any, expected: any, message: string) {
  const pass = actual === expected || Math.abs(actual - expected) < 0.01;
  assert(pass, `${message} (got ${actual}, expected ${expected})`);
}

function assertThrows(fn: () => void, message: string) {
  try {
    fn();
    console.log(`  ❌ ${message} (should have thrown)`);
    failCount++;
  } catch (e) {
    console.log(`  ✅ ${message}`);
    passCount++;
  }
}

// ── Test Data ────────────────────────────────────────────────────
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

// ── Tests ────────────────────────────────────────────────────────

console.log("\n📊 NUTRITION SERVICE - UNIT TESTS\n");

// Test 1: calculateNutritionFromSource - gram-based
console.log("1️⃣  Test calculateNutritionFromSource (gram-based)");
{
  const source = foodAsNutritionSource(sampleFood);
  const result100g = calculateNutritionFromSource(source, 100);
  assertEqual(result100g.calories, 150, "100g = 150 cal");
  assertEqual(result100g.protein, 10, "100g = 10g protein");

  const result50g = calculateNutritionFromSource(source, 50);
  assertEqual(result50g.calories, 75, "50g = 75 cal");
  assertEqual(result50g.protein, 5, "50g = 5g protein");

  const result250g = calculateNutritionFromSource(source, 250);
  assertEqual(result250g.calories, 375, "250g = 375 cal");
  assertEqual(result250g.protein, 25, "250g = 25g protein");

  assertThrows(
    () => calculateNutritionFromSource(source, 0),
    "Should throw error for 0 grams",
  );

  assertThrows(
    () => calculateNutritionFromSource(source, -100),
    "Should throw error for negative grams",
  );
}

// Test 2: convertServingQuantityToGrams
console.log("\n2️⃣  Test convertServingQuantityToGrams (serving to gram)");
{
  assertEqual(
    convertServingQuantityToGrams(100, 1),
    100,
    "1 serving of 100g = 100g",
  );
  assertEqual(
    convertServingQuantityToGrams(100, 2),
    200,
    "2 servings of 100g = 200g",
  );
  assertEqual(
    convertServingQuantityToGrams(100, 0.5),
    50,
    "0.5 servings of 100g = 50g",
  );
  assertEqual(
    convertServingQuantityToGrams(150, 2),
    300,
    "2 servings of 150g = 300g",
  );

  assertThrows(
    () => convertServingQuantityToGrams(100, 0),
    "Should throw error for 0 servings",
  );

  assertThrows(
    () => convertServingQuantityToGrams(100, -1),
    "Should throw error for negative servings",
  );
}

// Test 3: calculateRecipeIngredientsTotal
console.log("\n3️⃣  Test calculateRecipeIngredientsTotal (ingredient aggregation)");
{
  const ing1: RecipeIngredientCalcInput = {
    food: sampleFood,
    weightGrams: 100,
  };

  const result1 = calculateRecipeIngredientsTotal([ing1]);
  assertEqual(result1.totals.calories, 150, "Single 100g ingredient = 150 cal");
  assertEqual(result1.totalIngredientWeightGrams, 100, "Total weight = 100g");

  const ing2: RecipeIngredientCalcInput = {
    food: { ...sampleFood, calories: 200, protein: 15 },
    weightGrams: 50,
  };

  const result2 = calculateRecipeIngredientsTotal([ing1, ing2]);
  assertEqual(result2.totals.calories, 250, "Two ingredients = 250 cal");
  assertEqual(result2.totals.protein, 17.5, "Two ingredients = 17.5g protein");
  assertEqual(result2.totalIngredientWeightGrams, 150, "Total weight = 150g");

  assertThrows(
    () => calculateRecipeIngredientsTotal([]),
    "Empty ingredients should throw error",
  );
}

// Test 4: deriveRecipeNutrition - totalServings basis
console.log("\n4️⃣  Test deriveRecipeNutrition (recipe serving logic)");
{
  const totals = {
    calories: 800,
    protein: 60,
    carbs: 100,
    fat: 24,
    fiber: 8,
    sugar: 20,
    sodium: 1000,
  };

  const result = deriveRecipeNutrition(totals, 800, {
    totalServings: 4,
    cookedWeightGrams: null,
  });

  assertEqual(result.effectiveServings, 4, "Effective servings = 4");
  assertEqual(result.totalWeightGrams, 800, "Total weight = 800g");
  assertEqual(result.perServing.calories, 200, "Per serving = 200 cal");
  assertEqual(result.perServing.protein, 15, "Per serving = 15g protein");
  assertEqual(result.per100g.calories, 100, "Per 100g = 100 cal");

  assertThrows(
    () =>
      deriveRecipeNutrition(totals, 800, {
        totalServings: 4,
        cookedWeightGrams: 500,
      }),
    "Should throw error for both servings and cooked weight",
  );

  assertThrows(
    () =>
      deriveRecipeNutrition(totals, 800, {
        totalServings: null,
        cookedWeightGrams: null,
      }),
    "Should throw error for neither servings nor cooked weight",
  );
}

// Test 5: deriveRecipeNutrition - cookedWeightGrams basis
console.log("\n5️⃣  Test deriveRecipeNutrition (cooked weight basis)");
{
  const totals = {
    calories: 800,
    protein: 60,
    carbs: 100,
    fat: 24,
    fiber: 8,
    sugar: 20,
    sodium: 1000,
  };

  const result = deriveRecipeNutrition(totals, 1000, {
    totalServings: null,
    cookedWeightGrams: 500,
  });

  assertEqual(result.effectiveServings, 1, "Effective servings = 1");
  assertEqual(result.totalWeightGrams, 500, "Total weight = 500g (cooked)");
  assertEqual(result.per100g.calories, 160, "Per 100g = 160 cal");
}

// Test 6: Real-world scenario
console.log("\n6️⃣  Test real-world scenario (rice + chicken)");
{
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
    weightGrams: 150,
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
    weightGrams: 200,
  };

  const totals = calculateRecipeIngredientsTotal([rice, chicken]);
  const result = deriveRecipeNutrition(totals.totals, totals.totalIngredientWeightGrams, {
    totalServings: 3,
    cookedWeightGrams: null,
  });

  assert(result.totals.calories > 500, "Total calories > 500");
  assert(result.perServing.protein > 10, "Per serving protein > 10g");
  assert(result.per100g.calories > 100, "Per 100g calories > 100");
}

// Test 7: Edge cases
console.log("\n7️⃣  Test edge cases");
{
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
  assertEqual(result.calories, 0, "Zero food = 0 cal");

  const result1g = calculateNutritionFromSource(
    foodAsNutritionSource(sampleFood),
    1,
  );
  assertEqual(result1g.calories, 1.5, "1g = 1.5 cal");

  const result10kg = calculateNutritionFromSource(
    foodAsNutritionSource(sampleFood),
    10000,
  );
  assertEqual(result10kg.calories, 15000, "10kg = 15000 cal");
}

// Summary
console.log("\n" + "=".repeat(50));
console.log(`✅ Passed: ${passCount}`);
console.log(`❌ Failed: ${failCount}`);
console.log(`📊 Total: ${passCount + failCount}`);
console.log("=".repeat(50) + "\n");

if (failCount === 0) {
  console.log("🎉 ALL TESTS PASSED!\n");
  process.exit(0);
} else {
  console.log(`⚠️  ${failCount} test(s) failed\n`);
  process.exit(1);
}
