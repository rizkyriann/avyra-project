import { RECIPE_IMPORT_CONFIG, type RecipeKitchenUnit } from "@/lib/config/recipe-import-config";
import {
  calculateRecipeNutrition,
  type FoodNutritionInput,
  type RecipeIngredientCalcInput,
} from "@/lib/services/nutrition";

export interface EstimatorFood extends FoodNutritionInput {
  servingType: string;
  servingWeight: number;
}

export interface WeightRange {
  min: number;
  max: number;
}

export interface WeightEstimate {
  range: WeightRange | null;
  suggestedWeightGrams: number | null;
  weightIsEstimated: boolean;
  status: "RESOLVED" | "UNRESOLVED";
  reason: string;
}

export interface RecipeRangeIngredient {
  food: EstimatorFood;
  estimate: WeightEstimate;
}

export interface NutritionRange {
  calories: WeightRange;
  protein: WeightRange;
  carbs: WeightRange;
  fat: WeightRange;
}

function numberValue(value: string): number {
  return Number(value.replace(",", "."));
}

function roundGrams(value: number): number {
  return Math.max(1, Math.round(value));
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[()[\],.;:]/g, " ").replace(/\s+/g, " ").trim();
}

function detectUnit(value: string): RecipeKitchenUnit | null {
  const normalized = normalize(value);
  for (const [unit, aliases] of Object.entries(RECIPE_IMPORT_CONFIG.kitchenUnits) as [
    RecipeKitchenUnit,
    readonly string[],
  ][]) {
    if (aliases.some((alias) => normalized.includes(alias))) return unit;
  }
  return null;
}

function servingTypeMatchesUnit(servingType: string, unit: RecipeKitchenUnit): boolean {
  const normalized = normalize(servingType);
  return RECIPE_IMPORT_CONFIG.kitchenUnits[unit].some((alias) => normalized.includes(alias));
}

function parseNumericQuantity(quantityText: string): {
  min: number;
  max: number;
  unit: RecipeKitchenUnit | "g" | "kg" | null;
  isRange: boolean;
} | null {
  const normalized = normalize(quantityText);
  const rangeMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:-|–|sampai|hingga|s\/d)\s*(\d+(?:[.,]\d+)?)\s*([a-z]+)?/i,
  );
  const exactMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*([a-z]+)?/i);
  const match = rangeMatch ?? exactMatch;
  if (!match) return null;

  const min = numberValue(match[1]);
  const max = rangeMatch ? numberValue(match[2]) : min;
  const unitText = (rangeMatch ? match[3] : match[2]) ?? "";
  const unit = ["g", "gram", "gr", "grams"].includes(unitText)
    ? "g"
    : ["kg", "kilogram", "kilograms"].includes(unitText)
      ? "kg"
      : detectUnit(unitText);

  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) return null;
  return { min, max, unit, isRange: Boolean(rangeMatch) };
}

function fallbackEstimate(normalizedName: string, quantityText: string): WeightEstimate | null {
  const text = `${normalizedName} ${quantityText}`.toLowerCase();
  if (/(goreng|deep[- ]?fry|rendam).*(minyak|oil)|(?:minyak|oil).*(goreng|deep[- ]?fry|rendam)/.test(text)) {
    return {
      range: null,
      suggestedWeightGrams: null,
      weightIsEstimated: false,
      status: "UNRESOLVED",
      reason: "DEEP_FRYING_OIL_REQUIRES_REVIEW",
    };
  }

  const defaults = RECIPE_IMPORT_CONFIG.estimateDefaults;
  const selected =
    /(gula|madu|sirup|pemanis|sweetener)/.test(text)
      ? defaults.sweetener
      : /(kecap|saus|cuka|vinegar|dressing|condiment)/.test(text)
        ? defaults.liquidCondiment
        : /(minyak|oil|mentega|butter|margarin)/.test(text)
          ? defaults.panOilOrButter
          : /(garam|lada|merica|bumbu|rempah|seasoning|oregano|basil|kunyit|ketumbar)/.test(text)
            ? defaults.drySeasoning
            : null;

  if (!selected) {
    return {
      range: null,
      suggestedWeightGrams: null,
      weightIsEstimated: false,
      status: "UNRESOLVED",
      reason: "UNKNOWN_AMOUNT_REQUIRES_REVIEW",
    };
  }

  return {
    range: { min: selected.min, max: selected.max },
    suggestedWeightGrams: selected.suggested,
    weightIsEstimated: true,
    status: "RESOLVED",
    reason: "CONFIGURED_SECukupnya_FALLBACK",
  };
}

export function estimateIngredientWeight(
  quantityText: string,
  normalizedName: string,
  food: EstimatorFood | null,
  context = "",
): WeightEstimate {
  const numeric = parseNumericQuantity(quantityText);
  if (!numeric) return fallbackEstimate(normalizedName, `${quantityText} ${context}`) ?? {
    range: null,
    suggestedWeightGrams: null,
    weightIsEstimated: false,
    status: "UNRESOLVED",
    reason: "AMOUNT_REQUIRES_REVIEW",
  };

  if (numeric.unit === "g" || numeric.unit === "kg") {
    const multiplier = numeric.unit === "kg" ? 1000 : 1;
    const min = roundGrams(numeric.min * multiplier);
    const max = roundGrams(numeric.max * multiplier);
    return {
      range: { min, max },
      suggestedWeightGrams: roundGrams((min + max) / 2),
      weightIsEstimated: numeric.isRange,
      status: "RESOLVED",
      reason: numeric.isRange ? "SOURCE_WEIGHT_RANGE" : "SOURCE_EXACT_WEIGHT",
    };
  }

  if (numeric.unit && food && servingTypeMatchesUnit(food.servingType, numeric.unit)) {
    const min = roundGrams(numeric.min * food.servingWeight);
    const max = roundGrams(numeric.max * food.servingWeight);
    return {
      range: { min, max },
      suggestedWeightGrams: roundGrams((min + max) / 2),
      weightIsEstimated: true,
      status: "RESOLVED",
      reason: numeric.isRange ? "SOURCE_COUNT_RANGE_USING_FOOD_SERVING" : "SOURCE_UNIT_USING_FOOD_SERVING",
    };
  }

  return {
    range: null,
    suggestedWeightGrams: null,
    weightIsEstimated: false,
    status: "UNRESOLVED",
    reason: numeric.unit ? "FOOD_SERVING_UNIT_MISMATCH" : "MISSING_KITCHEN_UNIT",
  };
}

export function parseServingsText(value: string | null): { servings: number | null; estimated: boolean } {
  if (!value) return { servings: null, estimated: false };
  const match = normalize(value).match(/(\d+(?:[.,]\d+)?)\s*(?:-|–|sampai|hingga|s\/d)\s*(\d+(?:[.,]\d+)?)/);
  if (match) return { servings: Math.max(1, Math.round(numberValue(match[2]))), estimated: true };
  const exact = normalize(value).match(/\d+(?:[.,]\d+)?/);
  return exact ? { servings: Math.max(1, Math.round(numberValue(exact[0]))), estimated: false } : { servings: null, estimated: false };
}

export function estimateRecipeNutrition(
  ingredients: readonly RecipeRangeIngredient[],
  totalServings: number | null,
): NutritionRange | null {
  if (!totalServings || ingredients.some((ingredient) => !ingredient.estimate.range)) return null;

  const calculate = (edge: "min" | "max") => {
    const calculationInput: RecipeIngredientCalcInput[] = ingredients.map((ingredient) => ({
      food: ingredient.food,
      weightGrams: ingredient.estimate.range![edge],
    }));
    return calculateRecipeNutrition(calculationInput, { totalServings }).perServing;
  };

  const min = calculate("min");
  const max = calculate("max");
  return {
    calories: { min: min.calories, max: max.calories },
    protein: { min: min.protein, max: max.protein },
    carbs: { min: min.carbs, max: max.carbs },
    fat: { min: min.fat, max: max.fat },
  };
}
