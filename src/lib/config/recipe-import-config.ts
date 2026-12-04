export const RECIPE_IMPORT_CONFIG = {
  maxSourceCharacters: 20_000,
  maxUrlCharacters: 2_048,
  maxResponseBytes: 1_048_576,
  maxRedirects: 3,
  sourceTimeoutMs: 10_000,
  providerTimeoutMs: 30_000,
  maxProviderOutputTokens: 8_000,
  artifactTtlSeconds: 15 * 60,
  previewRateLimit: {
    limit: 10,
    window: "10 m" as const,
  },
  geminiModel: process.env.GEMINI_RECIPE_MODEL || "gemini-2.5-flash",
  kitchenUnits: {
    sdt: ["sdt", "sendok teh", "tsp"],
    sdm: ["sdm", "sendok makan", "tbsp"],
    cup: ["cup", "cangkir"],
    ml: ["ml", "mililiter"],
    butir: ["butir", "buah", "pcs", "piece"],
    lembar: ["lembar", "sheet"],
    siung: ["siung", "clove"],
  },
  estimateDefaults: {
    drySeasoning: { min: 1, max: 5, suggested: 3 },
    sweetener: { min: 2, max: 10, suggested: 6 },
    liquidCondiment: { min: 5, max: 30, suggested: 18 },
    panOilOrButter: { min: 5, max: 20, suggested: 12 },
  },
  nutritionBounds: {
    wholeRecipe: {
      calories: 100_000,
      protein: 10_000,
      carbs: 20_000,
      fat: 10_000,
      fiber: 10_000,
      sugar: 10_000,
      sodium: 1_000_000,
    },
  },
} as const;

export type RecipeKitchenUnit = keyof typeof RECIPE_IMPORT_CONFIG.kitchenUnits;
