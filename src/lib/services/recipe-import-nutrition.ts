import {
  recipeImportNutritionEstimateSchema,
  recipeImportNutritionInputSchema,
  type RecipeImportNutritionEstimate,
  type RecipeImportNutritionInput,
  type WholeRecipeNutrition,
} from "@/lib/schemas/recipe-import";

const nutritionFields = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "sugar",
  "sodium",
] as const;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function scaleNutrition(nutrition: WholeRecipeNutrition, factor: number): WholeRecipeNutrition {
  return Object.fromEntries(
    nutritionFields.map((field) => [field, round2(nutrition[field] * factor)]),
  ) as WholeRecipeNutrition;
}

export function deriveRecipeImportNutrition(
  input: RecipeImportNutritionInput & Pick<RecipeImportNutritionEstimate, "confidence" | "assumptions">,
): RecipeImportNutritionEstimate {
  const parsed = recipeImportNutritionInputSchema.parse(input);

  return recipeImportNutritionEstimateSchema.parse({
    ...parsed,
    perServing: scaleNutrition(parsed.wholeRecipe, 1 / parsed.totalServings),
    per100g: scaleNutrition(parsed.wholeRecipe, 100 / parsed.cookedWeightGrams),
    confidence: input.confidence,
    assumptions: input.assumptions,
    isEstimated: true,
  });
}
