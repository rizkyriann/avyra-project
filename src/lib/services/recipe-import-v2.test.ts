import { describe, expect, it } from "vitest";

import { FakeRecipeNutritionProvider } from "@/lib/services/ai/recipe-provider";
import { buildRecipeImportPreviewV2 } from "@/lib/services/recipe-import-v2";
import type { RecipeNutritionProviderOutput } from "@/lib/schemas/recipe-import";

const sourceText = [
  "Makan Siang Sehat: Paprika Tomat",
  "",
  "Bahan:",
  "1 sdm olive oil",
  "1 butir paprika merah",
  "",
  "Cara membuat:",
  "Iris tomat, masukkan wajan yang sudah diberi minyak panas.",
].join("\n");

const providerOutput: RecipeNutritionProviderOutput = {
  sourceTitle: "Makan Siang Sehat: Paprika Tomat",
  sourceInstructions: "Iris tomat, masukkan wajan yang sudah diberi minyak panas.",
  sourceServingsText: null,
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
    totalServings: 2,
    cookedWeightGrams: 400,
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
    assumptions: ["Berat matang diperkirakan 400 gram."],
  },
};

describe("buildRecipeImportPreviewV2", () => {
  it("builds a source-only preview without Food matching", async () => {
    const result = await buildRecipeImportPreviewV2(
      { inputType: "TEXT", text: sourceText },
      {
        adminId: "admin-1",
        provider: new FakeRecipeNutritionProvider(providerOutput),
      },
    );

    expect(result.preview.schemaVersion).toBe(2);
    expect(result.preview.sourceRawText).toBe(sourceText);
    expect(result.preview.ingredients).toEqual([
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
    ]);
    expect(result.preview.nutritionEstimate.perServing.calories).toBe(400);
    expect(result.preview.nutritionEstimate.per100g.calories).toBe(200);
    expect(result.artifact.adminId).toBe("admin-1");
    expect(result.artifact.sourceContentHash).toHaveLength(64);
  });

  it("rejects AI source fields that are not present in pasted text", async () => {
    const invalidProvider = new FakeRecipeNutritionProvider({
      ...providerOutput,
      sourceInstructions: "Instruksi yang tidak ada di sumber.",
    });

    await expect(
      buildRecipeImportPreviewV2(
        { inputType: "TEXT", text: sourceText },
        { adminId: "admin-1", provider: invalidProvider },
      ),
    ).rejects.toMatchObject({ code: "SOURCE_REVIEW_REQUIRED" });
  });
});
