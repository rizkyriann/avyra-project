import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";
import {
  recipeImportArtifactV2Schema,
  recipeImportPreviewV2Schema,
  type RecipeImportArtifactV2,
  type RecipeImportPreviewV2,
  type RecipeImportPreviewRequest,
} from "@/lib/schemas/recipe-import";
import { GeminiRecipeNutritionProvider } from "@/lib/services/ai/gemini-recipe-nutrition-provider";
import {
  RecipeProviderError,
  type RecipeNutritionProvider,
} from "@/lib/services/ai/recipe-provider";
import type { RecipeNutritionProviderOutput } from "@/lib/schemas/recipe-import";
import { deriveRecipeImportNutrition } from "@/lib/services/recipe-import-nutrition";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";
import {
  canonicalSourceHash,
  extractRecipeSource,
  type ExtractedRecipeSource,
} from "@/lib/services/recipe-source";

export interface RecipeImportV2BuildOptions {
  adminId: string;
  provider?: RecipeNutritionProvider;
  artifactVersion?: number;
}

export interface RecipeImportV2Assembly {
  preview: RecipeImportPreviewV2;
  artifact: RecipeImportArtifactV2;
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

function normalizeFragment(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLocaleLowerCase();
}

function containsFragment(source: string, fragment: string): boolean {
  return normalizeFragment(source).includes(normalizeFragment(fragment));
}

function assertProviderOrder(output: RecipeNutritionProviderOutput): void {
  const indexes = output.ingredients.map((ingredient) => ingredient.sourceIndex);
  if (indexes.some((index, position) => index !== position)) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Urutan bahan sumber tidak dapat diverifikasi.");
  }
}

function sourceFields(source: ExtractedRecipeSource, output: RecipeNutritionProviderOutput) {
  if (source.inputType === "TEXT") {
    if (!containsFragment(source.sourceTextForAi, output.sourceTitle)) {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Judul hasil AI tidak ditemukan pada teks sumber.");
    }
    if (!containsFragment(source.sourceTextForAi, output.sourceInstructions)) {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Instruksi hasil AI tidak ditemukan pada teks sumber.");
    }

    let searchStart = 0;
    const normalizedSource = normalizeFragment(source.sourceTextForAi);
    for (const ingredient of output.ingredients) {
      const normalizedIngredient = normalizeFragment(ingredient.sourceText);
      const currentIndex = normalizedSource.indexOf(normalizedIngredient, searchStart);
      if (currentIndex < 0) {
        throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Baris bahan hasil AI tidak sesuai teks sumber.");
      }
      searchStart = currentIndex + normalizedIngredient.length;
    }
  }

  const sourceIngredients = source.ingredients.length > 0 ? source.ingredients : output.ingredients;
  if (sourceIngredients.length !== output.ingredients.length) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Jumlah bahan sumber tidak dapat diverifikasi.");
  }

  return {
    title: source.sourceTitle ?? output.sourceTitle,
    instructions: source.sourceInstructions ?? output.sourceInstructions,
    servingsText: source.sourceServingsText ?? output.sourceServingsText ?? null,
    ingredients: output.ingredients.map((ingredient, index) => ({
      sourceIndex: index,
      sourceText: sourceIngredients[index].sourceText,
      normalizedName: ingredient.normalizedName,
      quantityText: ingredient.quantityText,
    })),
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

export async function buildRecipeImportPreviewV2(
  input: RecipeImportPreviewRequest,
  options: RecipeImportV2BuildOptions,
): Promise<RecipeImportV2Assembly> {
  const source = await extractRecipeSource(input);
  const provider = options.provider ?? new GeminiRecipeNutritionProvider();

  let extracted: RecipeNutritionProviderOutput;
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
  const nutrition = deriveRecipeImportNutrition(extracted.nutrition);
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
  const duplicateWarning = source.sourceUrl
    ? await (await import("@/lib/services/food-matcher")).findDuplicatePublicRecipe(
        source.sourceUrl,
        sourceContentHash,
      )
    : null;
  const expiresAt = new Date(Date.now() + RECIPE_IMPORT_CONFIG.artifactTtlSeconds * 1000).toISOString();
  const previewId = crypto.randomUUID();
  const preview = recipeImportPreviewV2Schema.parse({
    schemaVersion: 2,
    previewId,
    expiresAt,
    sourceTitle: structured.title,
    sourceInstructions: structured.instructions,
    sourceRawText: source.inputType === "TEXT" ? source.sourceTextForAi : null,
    sourceSiteName: source.sourceSiteName,
    sourceUrl: source.sourceUrl,
    sourceServingsText: structured.servingsText,
    recipe: {
      name: displayName(structured.title),
      description: displayDescription(structured.instructions),
      totalServings: nutrition.totalServings,
      cookedWeightGrams: nutrition.cookedWeightGrams,
    },
    ingredients: structured.ingredients,
    nutritionEstimate: {
      wholeRecipe: nutrition.wholeRecipe,
      perServing: nutrition.perServing,
      per100g: nutrition.per100g,
      confidence: nutrition.confidence,
      assumptions: nutrition.assumptions,
      isEstimated: true,
    },
    duplicateWarning,
  });

  const artifact = recipeImportArtifactV2Schema.parse({
    ...preview,
    adminId: options.adminId,
    artifactVersion: options.artifactVersion ?? 1,
    sourceFetchedAt: source.sourceFetchedAt?.toISOString() ?? null,
    sourceContentHash,
  });

  return { preview, artifact };
}
