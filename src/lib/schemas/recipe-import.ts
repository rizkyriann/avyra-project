import { z } from "zod";

import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";

const httpUrlSchema = z
  .string()
  .trim()
  .url("URL tidak valid")
  .max(2048, "URL maksimal 2048 karakter")
  .refine((value) => {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password;
  }, "URL harus HTTP(S) tanpa username atau password");

const sourceTextSchema = z.string().trim().min(1).max(20000);

export const recipeImportPreviewTextRequestSchema = z.object({
  inputType: z.literal("TEXT"),
  text: sourceTextSchema,
  attributionUrl: httpUrlSchema.optional(),
});

export const recipeImportPreviewUrlRequestSchema = z.object({
  inputType: z.literal("URL"),
  sourceUrl: httpUrlSchema,
});

export const recipeImportPreviewRequestSchema = z.discriminatedUnion("inputType", [
  recipeImportPreviewTextRequestSchema,
  recipeImportPreviewUrlRequestSchema,
]);

export type RecipeImportPreviewRequest = z.infer<typeof recipeImportPreviewRequestSchema>;

export const recipeProviderIngredientSchema = z.object({
  sourceIndex: z.number().int().nonnegative(),
  sourceText: z.string().trim().min(1).max(1000),
  normalizedName: z.string().trim().min(1).max(200),
  quantityText: z.string().trim().max(200).optional().default(""),
});

export const recipeProviderOutputSchema = z.object({
  sourceTitle: z.string().trim().min(1).max(20000),
  sourceInstructions: z.string().trim().min(1).max(20000),
  sourceServingsText: z.string().trim().max(200).optional().nullable(),
  ingredients: z.array(recipeProviderIngredientSchema).min(1),
});

export type RecipeProviderOutput = z.infer<typeof recipeProviderOutputSchema>;

const nutritionFields = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "sugar",
  "sodium",
] as const;

const wholeRecipeNutritionSchema = z.object(
  Object.fromEntries(
    nutritionFields.map((field) => [
      field,
      z
        .number()
        .finite()
        .nonnegative()
        .max(RECIPE_IMPORT_CONFIG.nutritionBounds.wholeRecipe[field]),
    ]),
  ) as Record<(typeof nutritionFields)[number], z.ZodNumber>,
);

export type WholeRecipeNutrition = z.infer<typeof wholeRecipeNutritionSchema>;

const recipeNutritionBasisSchema = z.object({
  totalServings: z.number().int().positive().max(100),
  cookedWeightGrams: z.number().finite().positive().max(50_000),
});

const recipeNutritionAssumptionsSchema = z.array(z.string().trim().min(1).max(500)).max(20);

export const recipeNutritionProviderOutputSchema = recipeProviderOutputSchema.extend({
  nutrition: recipeNutritionBasisSchema.extend({
    wholeRecipe: wholeRecipeNutritionSchema,
    confidence: z.number().finite().min(0).max(1),
    assumptions: recipeNutritionAssumptionsSchema,
  }),
});

export type RecipeNutritionProviderOutput = z.infer<typeof recipeNutritionProviderOutputSchema>;

export const recipeImportNutritionInputSchema = recipeNutritionBasisSchema.extend({
  wholeRecipe: wholeRecipeNutritionSchema,
});

export type RecipeImportNutritionInput = z.infer<typeof recipeImportNutritionInputSchema>;

export const recipeImportNutritionEstimateSchema = recipeImportNutritionInputSchema.extend({
  perServing: wholeRecipeNutritionSchema,
  per100g: wholeRecipeNutritionSchema,
  confidence: z.number().finite().min(0).max(1),
  assumptions: recipeNutritionAssumptionsSchema,
  isEstimated: z.literal(true),
});

export type RecipeImportNutritionEstimate = z.infer<typeof recipeImportNutritionEstimateSchema>;

const estimateRangeSchema = z.object({
  min: z.number().nonnegative(),
  max: z.number().nonnegative(),
});

const nutritionRangeSchema = z.object({
  calories: estimateRangeSchema,
  protein: estimateRangeSchema,
  carbs: estimateRangeSchema,
  fat: estimateRangeSchema,
});

export const recipeImportCandidateSchema = z.object({
  foodId: z.string().cuid(),
  foodName: z.string().min(1),
  confidence: z.number().min(0).max(1),
});

export const recipeImportPreviewIngredientSchema = z.object({
  sourceIndex: z.number().int().nonnegative(),
  sourceText: z.string().min(1),
  normalizedName: z.string().min(1),
  quantityText: z.string(),
  estimatedWeightRange: estimateRangeSchema.nullable(),
  suggestedWeightGrams: z.number().positive().nullable(),
  weightIsEstimated: z.boolean(),
  status: z.enum(["MATCHED", "UNRESOLVED"]),
  candidates: z.array(recipeImportCandidateSchema),
  selectedFoodId: z.string().cuid().nullable(),
});

export const recipeImportPreviewSchema = z.object({
  schemaVersion: z.literal(1),
  previewId: z.string().min(1).max(200),
  expiresAt: z.string().datetime(),
  sourceTitle: z.string().min(1),
  sourceInstructions: z.string().min(1),
  sourceSiteName: z.string().nullable(),
  sourceUrl: z.string().url().nullable(),
  sourceServingsText: z.string().nullable(),
  recipe: z.object({
    name: z.string().min(1).max(150),
    description: z.string().nullable(),
    totalServings: z.number().int().positive().nullable(),
  }),
  ingredients: z.array(recipeImportPreviewIngredientSchema).min(1),
  nutritionEstimate: z.object({
    perServing: nutritionRangeSchema,
    estimatedIngredientCount: z.number().int().nonnegative(),
  }).nullable(),
  duplicateWarning: z
    .object({ recipeId: z.string().cuid(), recipeName: z.string().min(1) })
    .nullable()
    .optional(),
});

export type RecipeImportPreview = z.infer<typeof recipeImportPreviewSchema>;

export const recipeImportArtifactSchema = recipeImportPreviewSchema.extend({
  adminId: z.string().min(1),
  artifactVersion: z.number().int().positive(),
  sourceFetchedAt: z.string().datetime().nullable(),
  sourceContentHash: z.string().length(64),
});

export type RecipeImportArtifact = z.infer<typeof recipeImportArtifactSchema>;

export const recipeImportPreviewV2IngredientSchema = z.object({
  sourceIndex: z.number().int().nonnegative(),
  sourceText: z.string().trim().min(1).max(1000),
  normalizedName: z.string().trim().min(1).max(200),
  quantityText: z.string().trim().max(200),
});

export const recipeImportPreviewV2NutritionSchema = z.object({
  wholeRecipe: wholeRecipeNutritionSchema,
  perServing: wholeRecipeNutritionSchema,
  per100g: wholeRecipeNutritionSchema,
  confidence: z.number().finite().min(0).max(1),
  assumptions: recipeNutritionAssumptionsSchema,
  isEstimated: z.literal(true),
});

export const recipeImportPreviewV2Schema = z.object({
  schemaVersion: z.literal(2),
  previewId: z.string().min(1).max(200),
  expiresAt: z.string().datetime(),
  sourceTitle: z.string().min(1).max(20000),
  sourceInstructions: z.string().min(1).max(20000),
  sourceRawText: z.string().nullable(),
  sourceSiteName: z.string().nullable(),
  sourceUrl: z.string().url().nullable(),
  sourceServingsText: z.string().nullable(),
  recipe: z.object({
    name: z.string().min(1).max(150),
    description: z.string().nullable(),
    totalServings: z.number().int().positive().max(100),
    cookedWeightGrams: z.number().positive().max(50_000),
  }),
  ingredients: z.array(recipeImportPreviewV2IngredientSchema).min(1),
  nutritionEstimate: recipeImportPreviewV2NutritionSchema,
  duplicateWarning: z
    .object({ recipeId: z.string().cuid(), recipeName: z.string().min(1) })
    .nullable(),
});

export type RecipeImportPreviewV2 = z.infer<typeof recipeImportPreviewV2Schema>;

export const recipeImportArtifactV2Schema = recipeImportPreviewV2Schema.extend({
  adminId: z.string().min(1),
  artifactVersion: z.number().int().positive(),
  sourceFetchedAt: z.string().datetime().nullable(),
  sourceContentHash: z.string().length(64),
});

export type RecipeImportArtifactV2 = z.infer<typeof recipeImportArtifactV2Schema>;

const publishRecipeV2BasisSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  photoUrl: z.string().url("URL gambar tidak valid").optional().nullable(),
  totalServings: z.number().int().positive().max(100).nullable().optional(),
  cookedWeightGrams: z.number().finite().positive().max(50_000).nullable().optional(),
});

const publishRecipeV2NutritionSchema = z.object({
  wholeRecipe: wholeRecipeNutritionSchema,
  confidence: z.number().finite().min(0).max(1),
  note: z.string().trim().max(500).optional().nullable(),
});

export const adminPublishRecipeV2Schema = z.object({
  previewId: z.string().min(1).max(200),
  recipe: publishRecipeV2BasisSchema,
  nutrition: publishRecipeV2NutritionSchema,
});

export type AdminPublishRecipeV2Input = z.infer<typeof adminPublishRecipeV2Schema>;

const publishRecipeBasisSchema = z
  .object({
    name: z.string().trim().min(1).max(150),
    totalServings: z.number().int().positive().max(100).nullable().optional(),
    cookedWeightGrams: z.number().positive().max(50000).nullable().optional(),
  })
  .refine((data) => (data.totalServings != null) !== (data.cookedWeightGrams != null), {
    message: "Isi salah satu: Total Servings atau Cooked Weight",
    path: ["totalServings"],
  });

export const adminPublishRecipeSchema = z.object({
  previewId: z.string().min(1).max(200),
  recipe: publishRecipeBasisSchema,
  ingredients: z
    .array(
      z.object({
        sourceIndex: z.number().int().nonnegative(),
        foodId: z.string().cuid(),
        weightGrams: z.number().positive().max(20000),
      }),
    )
    .min(1),
});

export type AdminPublishRecipeInput = z.infer<typeof adminPublishRecipeSchema>;
