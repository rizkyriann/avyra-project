import { describe, expect, it } from "vitest";

import {
  recipeNutritionProviderOutputSchema,
  type RecipeNutritionProviderOutput,
} from "@/lib/schemas/recipe-import";
import { FakeRecipeNutritionProvider } from "@/lib/services/ai/recipe-provider";
import { deriveRecipeImportNutrition } from "@/lib/services/recipe-import-nutrition";

const providerOutput: RecipeNutritionProviderOutput = {
  sourceTitle: "Makan Siang Sehat: Paprika Tomat",
  sourceInstructions: "Iris tomat, masukkan wajan yang sudah diberi minyak panas.",
  sourceServingsText: "3-4 orang",
  ingredients: [
    {
      sourceIndex: 0,
      sourceText: "1 sdm olive oil",
      normalizedName: "olive oil",
      quantityText: "1 sdm",
    },
    {
      sourceIndex: 1,
      sourceText: "1 butir paprika merah",
      normalizedName: "paprika merah",
      quantityText: "1 butir",
    },
  ],
  nutrition: {
    totalServings: 4,
    cookedWeightGrams: 800,
    wholeRecipe: {
      calories: 1600,
      protein: 80,
      carbs: 200,
      fat: 55,
      fiber: 20,
      sugar: 30,
      sodium: 2400,
    },
    confidence: 0.62,
    assumptions: ["Porsi sumber 3-4 orang dipakai sebagai 4 porsi."],
  },
};

describe("recipe nutrition provider contract", () => {
  it("accepts source-only ingredients without Food IDs", () => {
    const parsed = recipeNutritionProviderOutputSchema.parse(providerOutput);

    expect(parsed.ingredients[0]).not.toHaveProperty("foodId");
    expect(parsed.nutrition.wholeRecipe.calories).toBe(1600);
  });

  it("returns validated output through the fake provider", async () => {
    const provider = new FakeRecipeNutritionProvider(providerOutput);

    await expect(provider.extract({ sourceText: "recipe text", sourceUrl: null })).resolves.toEqual(
      providerOutput,
    );
  });

  it("rejects non-finite or excessive whole-recipe nutrition", () => {
    expect(() =>
      recipeNutritionProviderOutputSchema.parse({
        ...providerOutput,
        nutrition: {
          ...providerOutput.nutrition,
          wholeRecipe: { ...providerOutput.nutrition.wholeRecipe, calories: 100_001 },
        },
      }),
    ).toThrow();

    expect(() =>
      recipeNutritionProviderOutputSchema.parse({
        ...providerOutput,
        nutrition: {
          ...providerOutput.nutrition,
          wholeRecipe: { ...providerOutput.nutrition.wholeRecipe, protein: Number.NaN },
        },
      }),
    ).toThrow();
  });
});

describe("deriveRecipeImportNutrition", () => {
  it("derives per-serving and per-100g values from whole-recipe nutrition", () => {
    const result = deriveRecipeImportNutrition(providerOutput.nutrition);

    expect(result).toMatchObject({
      totalServings: 4,
      cookedWeightGrams: 800,
      perServing: {
        calories: 400,
        protein: 20,
        carbs: 50,
        fat: 13.75,
        fiber: 5,
        sugar: 7.5,
        sodium: 600,
      },
      per100g: {
        calories: 200,
        protein: 10,
        carbs: 25,
        fat: 6.88,
        fiber: 2.5,
        sugar: 3.75,
        sodium: 300,
      },
      confidence: 0.62,
      assumptions: ["Porsi sumber 3-4 orang dipakai sebagai 4 porsi."],
      isEstimated: true,
    });
  });

  it("rejects invalid recipe basis", () => {
    expect(() =>
      deriveRecipeImportNutrition({
        ...providerOutput.nutrition,
        totalServings: 0,
      }),
    ).toThrow();

    expect(() =>
      deriveRecipeImportNutrition({
        ...providerOutput.nutrition,
        cookedWeightGrams: -1,
      }),
    ).toThrow();
  });
});
