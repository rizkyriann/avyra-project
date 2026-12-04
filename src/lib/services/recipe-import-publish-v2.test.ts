import { describe, expect, it } from "vitest";

import { adminPublishRecipeV2Schema } from "@/lib/schemas/recipe-import";

const validPayload = {
  previewId: "preview-1",
  recipe: {
    name: "Paprika Tomat",
    description: "Iris tomat, lalu masak sampai matang.",
    photoUrl: "https://i.ibb.co/M5jBs3kS/Chat-GPT-Image-12-Agu-2026-21-29-40.png",
    totalServings: 2,
    cookedWeightGrams: 400,
  },
  nutrition: {
    wholeRecipe: {
      calories: 800,
      protein: 40,
      carbs: 100,
      fat: 30,
      fiber: 10,
      sugar: 15,
      sodium: 1200,
    },
    confidence: 0.75,
    note: "Berat matang diperkirakan dari resep sumber.",
  },
};

describe("adminPublishRecipeV2Schema", () => {
  it("accepts reviewed AI nutrition and recipe details", () => {
    expect(adminPublishRecipeV2Schema.parse(validPayload)).toEqual(validPayload);
  });

  it("allows the artifact nutrition basis to be used unchanged", () => {
    const parsed = adminPublishRecipeV2Schema.parse({
      ...validPayload,
      recipe: { name: "Paprika Tomat" },
      nutrition: { ...validPayload.nutrition, note: null },
    });

    expect(parsed.recipe.totalServings).toBeUndefined();
    expect(parsed.recipe.cookedWeightGrams).toBeUndefined();
  });

  it("rejects negative whole-recipe nutrition", () => {
    expect(() =>
      adminPublishRecipeV2Schema.parse({
        ...validPayload,
        nutrition: {
          ...validPayload.nutrition,
          wholeRecipe: { ...validPayload.nutrition.wholeRecipe, calories: -1 },
        },
      }),
    ).toThrow();
  });

  it("rejects an invalid image URL", () => {
    expect(() =>
      adminPublishRecipeV2Schema.parse({
        ...validPayload,
        recipe: { ...validPayload.recipe, photoUrl: "not-a-url" },
      }),
    ).toThrow();
  });

  it("rejects an overlong recipe description", () => {
    expect(() =>
      adminPublishRecipeV2Schema.parse({
        ...validPayload,
        recipe: { ...validPayload.recipe, description: "x".repeat(1001) },
      }),
    ).toThrow();
  });
});
