import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";
import {
  recipeImportArtifactSchema,
  recipeImportPreviewSchema,
  type RecipeImportArtifact,
  type RecipeImportPreview,
  type RecipeImportPreviewRequest,
} from "@/lib/schemas/recipe-import";
import { findDuplicatePublicRecipe, findPublicFoodCandidates, type FoodMatch } from "@/lib/services/food-matcher";
import {
  estimateIngredientWeight,
  estimateRecipeNutrition,
  parseServingsText,
  type EstimatorFood,
  type WeightEstimate,
} from "@/lib/services/recipe-range-estimator";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";
import {
  canonicalSourceHash,
  extractRecipeSource,
  type ExtractedRecipeSource,
} from "@/lib/services/recipe-source";
import {
  GeminiRecipeProvider,
} from "@/lib/services/ai/gemini-recipe-provider";
import { RecipeProviderError, type RecipeProvider } from "@/lib/services/ai/recipe-provider";
import type { RecipeProviderOutput } from "@/lib/schemas/recipe-import";

export interface RecipeImportBuildOptions {
  adminId: string;
  provider?: RecipeProvider;
  artifactVersion?: number;
}

export interface RecipeImportAssembly {
  preview: RecipeImportPreview;
  artifact: RecipeImportArtifact;
}

function mapProviderError(error: RecipeProviderError): RecipeImportError {
  switch (error.code) {
    case "CONFIGURATION":
      return new RecipeImportError("AI_CONFIGURATION", "AI provider belum dikonfigurasi.");
    case "TIMEOUT":
      return new RecipeImportError("AI_TIMEOUT", "AI provider melebihi batas waktu.");
    case "RATE_LIMITED":
      return new RecipeImportError("AI_RATE_LIMITED", "AI provider sedang membatasi request.");
    case "INVALID_OUTPUT":
      return new RecipeImportError("AI_INVALID_OUTPUT", "AI tidak mengembalikan struktur resep yang valid.");
    default:
      return new RecipeImportError("IMPORT_UNAVAILABLE", "Layanan import sedang tidak tersedia.");
  }
}

function assertProviderOrder(output: RecipeProviderOutput): void {
  const indexes = output.ingredients.map((ingredient) => ingredient.sourceIndex);
  if (indexes.some((index, position) => index !== position)) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Urutan bahan sumber tidak dapat diverifikasi.");
  }
}

function sourceFields(source: ExtractedRecipeSource, output: RecipeProviderOutput) {
  const title = source.sourceTitle ?? output.sourceTitle;
  const instructions = source.sourceInstructions ?? output.sourceInstructions;
  const servingsText = source.sourceServingsText ?? output.sourceServingsText ?? null;
  const exactIngredients = source.ingredients.length > 0 ? source.ingredients : output.ingredients;

  if (source.ingredients.length > 0 && source.ingredients.length !== output.ingredients.length) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Jumlah bahan sumber tidak dapat diverifikasi.");
  }
  if (!title || !instructions || exactIngredients.length === 0) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Sumber resep belum memiliki struktur yang cukup akurat.");
  }

  return {
    title,
    instructions,
    servingsText,
    ingredients: output.ingredients.map((ingredient, index) => ({
      sourceIndex: index,
      sourceText: exactIngredients[index].sourceText,
      normalizedName: ingredient.normalizedName,
      quantityText: ingredient.quantityText,
    })),
  };
}

function toEstimatorFood(food: FoodMatch): EstimatorFood {
  return {
    servingType: food.servingType,
    servingWeight: food.servingWeight,
    calories: food.calories,
    protein: food.protein,
    carbs: food.carbs,
    fat: food.fat,
    fiber: food.fiber,
    sugar: food.sugar,
    sodium: food.sodium,
  };
}

function displayName(value: string): string {
  const trimmed = value.trim();
  return trimmed.length <= 150 ? trimmed : `${trimmed.slice(0, 147).trimEnd()}...`;
}

function displayDescription(value: string): string {
  const trimmed = value.trim();
  return trimmed.length <= 1000 ? trimmed : `${trimmed.slice(0, 997).trimEnd()}...`;
}

function previewIngredient(
  ingredient: ReturnType<typeof sourceFields>["ingredients"][number],
  candidates: FoodMatch[],
  context: string,
): {
  preview: RecipeImportPreview["ingredients"][number];
  estimate: WeightEstimate;
  food: EstimatorFood | null;
} {
  const selected = candidates[0] && candidates[0].confidence >= 0.5 ? candidates[0] : null;
  const food = selected ? toEstimatorFood(selected) : null;
  const estimate = estimateIngredientWeight(
    ingredient.quantityText,
    ingredient.normalizedName,
    food,
    context,
  );
  const matched = Boolean(selected) && estimate.status === "RESOLVED";

  return {
    preview: {
      sourceIndex: ingredient.sourceIndex,
      sourceText: ingredient.sourceText,
      normalizedName: ingredient.normalizedName,
      quantityText: ingredient.quantityText,
      estimatedWeightRange: estimate.range,
      suggestedWeightGrams: estimate.suggestedWeightGrams,
      weightIsEstimated: estimate.weightIsEstimated,
      status: matched ? "MATCHED" : "UNRESOLVED",
      candidates: candidates.map((candidate) => ({
        foodId: candidate.id,
        foodName: candidate.name,
        confidence: candidate.confidence,
      })),
      selectedFoodId: selected?.id ?? null,
    },
    estimate,
    food,
  };
}

export async function buildRecipeImportPreview(
  input: RecipeImportPreviewRequest,
  options: RecipeImportBuildOptions,
): Promise<RecipeImportAssembly> {
  const source = await extractRecipeSource(input);
  const provider = options.provider ?? new GeminiRecipeProvider();

  let extracted: RecipeProviderOutput;
  try {
    extracted = await provider.extract({
      sourceText: source.sourceTextForAi,
      sourceUrl: source.sourceUrl,
    });
  } catch (error) {
    if (error instanceof RecipeProviderError) throw mapProviderError(error);
    throw error;
  }
  assertProviderOrder(extracted);

  const structured = sourceFields(source, extracted);
  const ingredientResults = [];
  for (const ingredient of structured.ingredients) {
    const candidates = await findPublicFoodCandidates(ingredient.normalizedName);
    ingredientResults.push(previewIngredient(ingredient, candidates, structured.instructions));
  }

  const servings = parseServingsText(structured.servingsText).servings;
  const nutritionIngredients = ingredientResults.map((result) => ({
    food: result.food!,
    estimate: result.estimate,
  }));
  const allIngredientsResolved = ingredientResults.every(
    (ingredient) => Boolean(ingredient.food) && ingredient.estimate.status === "RESOLVED",
  );
  const nutritionEstimate = allIngredientsResolved
    ? estimateRecipeNutrition(nutritionIngredients, servings)
    : null;
  const sourceIngredients = structured.ingredients.map(({ sourceIndex, sourceText }) => ({
    sourceIndex,
    sourceText,
  }));
  const sourceContentHash = canonicalSourceHash({
    sourceUrl: source.sourceUrl,
    sourceTitle: structured.title,
    sourceInstructions: structured.instructions,
    sourceServingsText: structured.servingsText,
    ingredients: sourceIngredients,
    sourceSiteName: source.sourceSiteName,
  });
  const duplicateWarning = await findDuplicatePublicRecipe(source.sourceUrl, sourceContentHash);
  const expiresAt = new Date(Date.now() + RECIPE_IMPORT_CONFIG.artifactTtlSeconds * 1000).toISOString();
  const previewId = crypto.randomUUID();
  const preview = recipeImportPreviewSchema.parse({
    schemaVersion: 1,
    previewId,
    expiresAt,
    sourceTitle: structured.title,
    sourceInstructions: structured.instructions,
    sourceSiteName: source.sourceSiteName,
    sourceUrl: source.sourceUrl,
    sourceServingsText: structured.servingsText,
    recipe: {
      name: displayName(structured.title),
      description: displayDescription(structured.instructions),
      totalServings: servings,
    },
    ingredients: ingredientResults.map((result) => result.preview),
    nutritionEstimate: nutritionEstimate
      ? {
          perServing: nutritionEstimate,
          estimatedIngredientCount: ingredientResults.filter((result) => result.estimate.weightIsEstimated).length,
        }
      : null,
    duplicateWarning,
  });

  const artifact = recipeImportArtifactSchema.parse({
    ...preview,
    adminId: options.adminId,
    artifactVersion: options.artifactVersion ?? 1,
    sourceFetchedAt: source.sourceFetchedAt?.toISOString() ?? null,
    sourceContentHash,
  });

  return { preview, artifact };
}

export async function refreshRecipeImportArtifact(
  artifact: RecipeImportArtifact,
): Promise<RecipeImportArtifact> {
  const ingredientResults = [];
  for (const ingredient of artifact.ingredients) {
    const candidates = await findPublicFoodCandidates(ingredient.normalizedName);
    ingredientResults.push(
      previewIngredient(
        {
          sourceIndex: ingredient.sourceIndex,
          sourceText: ingredient.sourceText,
          normalizedName: ingredient.normalizedName,
          quantityText: ingredient.quantityText,
        },
        candidates,
        artifact.sourceInstructions,
      ),
    );
  }

  const nutritionIngredients = ingredientResults.map((result) => ({
    food: result.food!,
    estimate: result.estimate,
  }));
  const allIngredientsResolved = ingredientResults.every(
    (ingredient) => Boolean(ingredient.food) && ingredient.estimate.status === "RESOLVED",
  );
  const nutritionEstimate = allIngredientsResolved
    ? estimateRecipeNutrition(nutritionIngredients, artifact.recipe.totalServings)
    : null;

  return recipeImportArtifactSchema.parse({
    ...artifact,
    artifactVersion: artifact.artifactVersion + 1,
    ingredients: ingredientResults.map((result) => result.preview),
    nutritionEstimate: nutritionEstimate
      ? {
          perServing: nutritionEstimate,
          estimatedIngredientCount: ingredientResults.filter((result) => result.estimate.weightIsEstimated).length,
        }
      : null,
  });
}
