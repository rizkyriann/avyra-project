// lib/services/nutrition.ts

/**
 * Nutrition calculation engine — PRD Section 12, 13, 18.
 * Semua fungsi di sini PURE (tidak query DB, tidak side effect) supaya
 * gampang di-unit-test secara terisolasi (task 1.4.3). Pemanggil (API
 * route / server action) bertanggung jawab fetch data dari Prisma lalu
 * memetakannya ke tipe input di bawah.
 */

export class NutritionCalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NutritionCalculationError";
  }
}

// ── Shared types ─────────────────────────────────────────────────

export interface NutritionSnapshot {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

/**
 * Bentuk generik "sumber nutrisi per X gram" — Food dan Recipe
 * sama-sama dipetakan ke bentuk ini sebelum dihitung, supaya satu
 * fungsi kalkulasi (`calculateNutritionFromSource`) bisa dipakai untuk
 * keduanya. Ini yang mewujudkan "Recipes behave exactly like Foods"
 * (PRD Section 13) di level kalkulasi, bukan cuma di level UI.
 */
export interface NutritionSource {
  /** Berat (gram) yang jadi basis nilai nutrisi di bawah. */
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

/** Subset field Food yang relevan untuk kalkulasi (PRD Section 11). */
export interface FoodNutritionInput {
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

/** Subset field Recipe (hasil hitung per-100g) yang relevan untuk
 * dipakai ulang sebagai sumber nutrisi saat recipe di-log sebagai
 * meal item (PRD Section 13: "Recipes behave exactly like foods"). */
export interface RecipeNutritionPer100g {
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sugarPer100g: number;
  sodiumPer100g: number;
}

export interface RecipeIngredientCalcInput {
  food: FoodNutritionInput;
  weightGrams: number;
}

export interface RecipeServingBasis {
  totalServings?: number | null;
  cookedWeightGrams?: number | null;
}

export interface RecipeDerivedNutrition {
  totals: NutritionSnapshot;
  perServing: NutritionSnapshot;
  per100g: NutritionSnapshot;
  /** Servings efektif yang dipakai untuk hitung perServing — lihat
   * catatan asumsi di deriveRecipeNutrition(). */
  effectiveServings: number;
  /** Berat total (gram) yang dipakai sebagai basis per100g. */
  totalWeightGrams: number;
}

// ── Helpers ──────────────────────────────────────────────────────

/** Bulatkan ke 2 desimal — cukup presisi untuk data nutrisi, sekaligus
 * menghindari noise floating-point menumpuk di UI. */
function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundSnapshot(snapshot: NutritionSnapshot): NutritionSnapshot {
  return {
    calories: round2(snapshot.calories),
    protein: round2(snapshot.protein),
    carbs: round2(snapshot.carbs),
    fat: round2(snapshot.fat),
    fiber: round2(snapshot.fiber),
    sugar: round2(snapshot.sugar),
    sodium: round2(snapshot.sodium),
  };
}

const ZERO_SNAPSHOT: NutritionSnapshot = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sugar: 0,
  sodium: 0,
};

// ── Mappers: Food / Recipe → NutritionSource ───────────────────────

export function foodAsNutritionSource(food: FoodNutritionInput): NutritionSource {
  if (food.servingWeight <= 0) {
    throw new NutritionCalculationError("Food servingWeight harus lebih dari 0");
  }
  return {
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

/**
 * Recipe selalu dipetakan dengan basis 100g (bukan servingWeight
 * arbitrer seperti Food), karena MealItem.quantityGrams selalu dalam
 * gram (schema.prisma) — memakai per-100g sebagai "densitas nutrisi"
 * membuat konversi gram → nutrisi konsisten untuk resep apa pun,
 * terlepas dari apakah resep itu dibuat lewat jalur totalServings
 * atau cookedWeightGrams.
 */
export function recipeAsNutritionSource(recipe: RecipeNutritionPer100g): NutritionSource {
  return {
    servingWeight: 100,
    calories: recipe.caloriesPer100g,
    protein: recipe.proteinPer100g,
    carbs: recipe.carbsPer100g,
    fat: recipe.fatPer100g,
    fiber: recipe.fiberPer100g,
    sugar: recipe.sugarPer100g,
    sodium: recipe.sodiumPer100g,
  };
}

// ── Core scaling function ───────────────────────────────────────

/**
 * Hitung nutrisi untuk sejumlah `quantityGrams` dari sebuah
 * NutritionSource (Food atau Recipe yang sudah dipetakan). Ini fungsi
 * inti yang dipakai di meal logging (PRD Section 12) — hasilnya adalah
 * snapshot yang disimpan langsung ke MealItem (PRD Section 18: no
 * live recalculation, snapshot self-contained).
 */
export function calculateNutritionFromSource(
  source: NutritionSource,
  quantityGrams: number,
): NutritionSnapshot {
  if (quantityGrams <= 0) {
    throw new NutritionCalculationError("Kuantitas harus lebih dari 0 gram");
  }
  if (source.servingWeight <= 0) {
    throw new NutritionCalculationError(
      "Nutrition source tidak valid: servingWeight harus lebih dari 0",
    );
  }

  const factor = quantityGrams / source.servingWeight;

  return roundSnapshot({
    calories: source.calories * factor,
    protein: source.protein * factor,
    carbs: source.carbs * factor,
    fat: source.fat * factor,
    fiber: source.fiber * factor,
    sugar: source.sugar * factor,
    sodium: source.sodium * factor,
  });
}

/**
 * Konversi input "serving count" (mis. user pilih "2 piece") ke gram,
 * dipakai untuk toggle gram/serving di UI meal logging (PRD Section 12
 * UX recommendation). Dipanggil SEBELUM
 * calculateNutritionFromSource — quantityGrams yang disimpan ke
 * MealItem selalu dalam gram, sesuai schema.prisma.
 */
export function convertServingQuantityToGrams(servingWeight: number, servingCount: number): number {
  if (servingCount <= 0) {
    throw new NutritionCalculationError("Jumlah serving harus lebih dari 0");
  }
  if (servingWeight <= 0) {
    throw new NutritionCalculationError("servingWeight harus lebih dari 0");
  }
  return round2(servingWeight * servingCount);
}

// ── Meal item — top-level dispatcher (dipakai langsung oleh
//    POST /api/v1/meal-logs/items, task 2.3.2) ─────────────────────

export type MealItemNutritionInput =
  | { sourceType: "FOOD"; food: FoodNutritionInput; quantityGrams: number }
  | { sourceType: "RECIPE"; recipe: RecipeNutritionPer100g; quantityGrams: number };

/**
 * Satu pintu masuk untuk menghitung snapshot nutrisi MealItem, baik
 * dari Food maupun Recipe. Route handler cukup fetch salah satu (Food
 * atau Recipe) dari DB sesuai foodId/recipeId yang dikirim client,
 * lalu panggil fungsi ini — tidak perlu tahu detail pemetaan internal.
 */
export function calculateMealItemNutrition(input: MealItemNutritionInput): NutritionSnapshot {
  const source =
    input.sourceType === "FOOD"
      ? foodAsNutritionSource(input.food)
      : recipeAsNutritionSource(input.recipe);

  return calculateNutritionFromSource(source, input.quantityGrams);
}

// ── Recipe ingredient aggregation (PRD Section 13) ─────────────────

function sumNutrition(snapshots: NutritionSnapshot[]): NutritionSnapshot {
  const total = snapshots.reduce(
    (acc, s) => ({
      calories: acc.calories + s.calories,
      protein: acc.protein + s.protein,
      carbs: acc.carbs + s.carbs,
      fat: acc.fat + s.fat,
      fiber: acc.fiber + s.fiber,
      sugar: acc.sugar + s.sugar,
      sodium: acc.sodium + s.sodium,
    }),
    ZERO_SNAPSHOT,
  );
  return roundSnapshot(total);
}

/**
 * Jumlahkan nutrisi seluruh ingredient sebuah resep. Dipanggil saat
 * create/update Recipe (task 2.6.2), sebelum diteruskan ke
 * deriveRecipeNutrition() untuk dapat per-serving & per-100g.
 */
export function calculateRecipeIngredientsTotal(ingredients: RecipeIngredientCalcInput[]): {
  totals: NutritionSnapshot;
  totalIngredientWeightGrams: number;
} {
  if (ingredients.length === 0) {
    throw new NutritionCalculationError("Resep harus punya minimal 1 ingredient");
  }

  const perIngredientSnapshots = ingredients.map(({ food, weightGrams }) =>
    calculateNutritionFromSource(foodAsNutritionSource(food), weightGrams),
  );

  const totalIngredientWeightGrams = round2(ingredients.reduce((sum, i) => sum + i.weightGrams, 0));

  return {
    totals: sumNutrition(perIngredientSnapshots),
    totalIngredientWeightGrams,
  };
}

/**
 * Derive Nutrition per Serving & per 100g dari total nutrisi resep
 * (PRD Section 13, 18).
 *
 * ASUMSI DESAIN (tidak eksplisit dijelaskan di PRD, didokumentasikan
 * di sini karena caloriesPerServe/dst di schema.prisma bersifat
 * required, bukan nullable — jadi harus selalu ada nilainya walau
 * user hanya mengisi salah satu dari totalServings/cookedWeightGrams):
 *
 * 1. per100g SELALU dihitung (PRD eksplisit: "always computed as a
 *    normalized reference regardless of path"). Basis beratnya:
 *    - pakai cookedWeightGrams kalau diisi (jalur cooked-weight)
 *    - fallback ke total berat ingredient mentah kalau user hanya
 *      mengisi totalServings (jalur servings)
 * 2. perServing tetap dihitung di kedua jalur:
 *    - pakai totalServings kalau diisi (jalur servings)
 *    - fallback ke effectiveServings = 1 (anggap "1 resep utuh = 1
 *      serving") kalau user hanya mengisi cookedWeightGrams — supaya
 *      field required di DB tetap terisi dengan nilai yang masuk
 *      akal (nutrisi total resep itu sendiri).
 */
export function deriveRecipeNutrition(
  totals: NutritionSnapshot,
  totalIngredientWeightGrams: number,
  basis: RecipeServingBasis,
): RecipeDerivedNutrition {
  const hasServings = basis.totalServings != null;
  const hasCookedWeight = basis.cookedWeightGrams != null;

  if (hasServings && hasCookedWeight) {
    throw new NutritionCalculationError(
      "Tidak boleh mengisi Total Servings dan Final Cooked Weight sekaligus",
    );
  }
  if (!hasServings && !hasCookedWeight) {
    throw new NutritionCalculationError("Isi salah satu: Total Servings atau Final Cooked Weight");
  }
  if (hasServings && (basis.totalServings as number) <= 0) {
    throw new NutritionCalculationError("Total Servings harus lebih dari 0");
  }
  if (hasCookedWeight && (basis.cookedWeightGrams as number) <= 0) {
    throw new NutritionCalculationError("Final Cooked Weight harus lebih dari 0");
  }

  const totalWeightGrams = hasCookedWeight
    ? (basis.cookedWeightGrams as number)
    : totalIngredientWeightGrams;

  const effectiveServings = hasServings ? (basis.totalServings as number) : 1;

  const perServingFactor = 1 / effectiveServings;
  const per100gFactor = 100 / totalWeightGrams;

  const perServing = roundSnapshot({
    calories: totals.calories * perServingFactor,
    protein: totals.protein * perServingFactor,
    carbs: totals.carbs * perServingFactor,
    fat: totals.fat * perServingFactor,
    fiber: totals.fiber * perServingFactor,
    sugar: totals.sugar * perServingFactor,
    sodium: totals.sodium * perServingFactor,
  });

  const per100g = roundSnapshot({
    calories: totals.calories * per100gFactor,
    protein: totals.protein * per100gFactor,
    carbs: totals.carbs * per100gFactor,
    fat: totals.fat * per100gFactor,
    fiber: totals.fiber * per100gFactor,
    sugar: totals.sugar * per100gFactor,
    sodium: totals.sodium * per100gFactor,
  });

  return { totals, perServing, per100g, effectiveServings, totalWeightGrams };
}

/**
 * Fungsi gabungan untuk dipanggil langsung dari service create/update
 * Recipe (task 2.6.2): dari daftar ingredient + basis serving/cooked-weight,
 * langsung hasilkan semua field yang perlu disimpan ke tabel Recipe
 * (caloriesPerServe...caloriesPer100g, dst).
 */
export function calculateRecipeNutrition(
  ingredients: RecipeIngredientCalcInput[],
  basis: RecipeServingBasis,
): RecipeDerivedNutrition {
  const { totals, totalIngredientWeightGrams } = calculateRecipeIngredientsTotal(ingredients);
  return deriveRecipeNutrition(totals, totalIngredientWeightGrams, basis);
}
