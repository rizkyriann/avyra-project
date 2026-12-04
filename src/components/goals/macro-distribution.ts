export const AMDR_LIMITS = {
  protein: { min: 10, max: 35 },
  carbs: { min: 45, max: 65 },
  fat: { min: 20, max: 35 },
} as const;

export const DEFAULT_AMDR_DISTRIBUTION = {
  protein: 30,
  carbs: 45,
  fat: 25,
} as const;

export const MACRO_CALORIE_FACTORS = {
  protein: 4,
  carbs: 4,
  fat: 9,
} as const;

export type MacroKey = keyof typeof AMDR_LIMITS;
export type MacroDistribution = Record<MacroKey, number>;
export type MacroGrams = Record<MacroKey, number>;

const MACRO_KEYS = Object.keys(AMDR_LIMITS) as MacroKey[];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Clamps an AMDR distribution and keeps the total at 100%. The adjustment
 * order preserves protein first, then uses carbs and fat to absorb the gap.
 * This normalizes the legacy 30/40/30 suggestion to 30/45/25.
 */
export function normalizeDistribution(preferred: Partial<MacroDistribution>): MacroDistribution {
  const distribution: MacroDistribution = {
    protein: clamp(
      preferred.protein ?? DEFAULT_AMDR_DISTRIBUTION.protein,
      AMDR_LIMITS.protein.min,
      AMDR_LIMITS.protein.max,
    ),
    carbs: clamp(
      preferred.carbs ?? DEFAULT_AMDR_DISTRIBUTION.carbs,
      AMDR_LIMITS.carbs.min,
      AMDR_LIMITS.carbs.max,
    ),
    fat: clamp(
      preferred.fat ?? DEFAULT_AMDR_DISTRIBUTION.fat,
      AMDR_LIMITS.fat.min,
      AMDR_LIMITS.fat.max,
    ),
  };

  let difference = 100 - MACRO_KEYS.reduce((sum, key) => sum + distribution[key], 0);
  const adjustmentOrder: MacroKey[] =
    difference < 0 ? ["fat", "protein", "carbs"] : ["carbs", "fat", "protein"];

  for (const key of adjustmentOrder) {
    if (difference === 0) break;

    if (difference > 0) {
      const room = AMDR_LIMITS[key].max - distribution[key];
      const adjustment = Math.min(difference, room);
      distribution[key] += adjustment;
      difference -= adjustment;
    } else {
      const room = distribution[key] - AMDR_LIMITS[key].min;
      const adjustment = Math.min(-difference, room);
      distribution[key] -= adjustment;
      difference += adjustment;
    }
  }

  return distribution;
}

/**
 * Changes one slider and finds the closest valid pair for the other sliders.
 * The previous relationship between the untouched macros is preserved when
 * the AMDR limits allow it.
 */
export function updateDistribution(
  current: MacroDistribution,
  key: MacroKey,
  nextValue: number,
): MacroDistribution {
  const selected = clamp(nextValue, AMDR_LIMITS[key].min, AMDR_LIMITS[key].max);
  const otherKeys = MACRO_KEYS.filter((macroKey) => macroKey !== key) as [MacroKey, MacroKey];
  const [firstKey, secondKey] = otherKeys;
  const remaining = 100 - selected;

  let best = { ...current, [key]: selected };
  let bestDistance = Number.POSITIVE_INFINITY;

  for (
    let firstValue = AMDR_LIMITS[firstKey].min;
    firstValue <= AMDR_LIMITS[firstKey].max;
    firstValue += 1
  ) {
    const secondValue = remaining - firstValue;
    if (secondValue < AMDR_LIMITS[secondKey].min || secondValue > AMDR_LIMITS[secondKey].max) {
      continue;
    }

    const distance =
      (firstValue - current[firstKey]) ** 2 + (secondValue - current[secondKey]) ** 2;
    if (distance < bestDistance) {
      best = { ...current, [key]: selected, [firstKey]: firstValue, [secondKey]: secondValue };
      bestDistance = distance;
    }
  }

  return best;
}

export function distributionToGrams(calories: number, distribution: MacroDistribution): MacroGrams {
  return {
    protein: Math.round((calories * (distribution.protein / 100)) / MACRO_CALORIE_FACTORS.protein),
    carbs: Math.round((calories * (distribution.carbs / 100)) / MACRO_CALORIE_FACTORS.carbs),
    fat: Math.round((calories * (distribution.fat / 100)) / MACRO_CALORIE_FACTORS.fat),
  };
}

export function gramsToDistribution(calories: number, grams: MacroGrams): MacroDistribution {
  if (calories <= 0) return { ...DEFAULT_AMDR_DISTRIBUTION };

  const calorieTotals = {
    protein: grams.protein * MACRO_CALORIE_FACTORS.protein,
    carbs: grams.carbs * MACRO_CALORIE_FACTORS.carbs,
    fat: grams.fat * MACRO_CALORIE_FACTORS.fat,
  };
  const total = calorieTotals.protein + calorieTotals.carbs + calorieTotals.fat;

  if (total <= 0) return { ...DEFAULT_AMDR_DISTRIBUTION };

  return normalizeDistribution({
    protein: (calorieTotals.protein / total) * 100,
    carbs: (calorieTotals.carbs / total) * 100,
    fat: (calorieTotals.fat / total) * 100,
  });
}
