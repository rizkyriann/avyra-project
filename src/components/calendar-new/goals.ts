// components/calendar-new/goals.ts
/**
 * Resolusi target nutrisi per tanggal (task 2.7.4).
 * NutritionGoal dibuat dengan versioning (effectiveFrom/effectiveTo).
 * Untuk evaluasi status warna calendar, pilih goal yang berlaku pada
 * tanggal terkait, bukan goal aktif sekarang.
 */

export interface NutritionGoalTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionGoalVersion extends NutritionGoalTarget {
  id: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export const DEFAULT_GOALS: NutritionGoalTarget = {
  calories: 2000,
  protein: 150,
  carbs: 200,
  fat: 65,
};

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

export function getGoalForDate(
  goals: NutritionGoalVersion[],
  dateKey: string,
): NutritionGoalTarget {
  let best: NutritionGoalVersion | null = null;

  for (const goal of goals) {
    const fromKey = toDateKey(goal.effectiveFrom);
    if (fromKey > dateKey) continue;

    if (goal.effectiveTo) {
      const toKey = toDateKey(goal.effectiveTo);
      if (toKey <= dateKey) continue;
    }

    if (!best || fromKey > toDateKey(best.effectiveFrom)) {
      best = goal;
    }
  }

  return best
    ? { calories: best.calories, protein: best.protein, carbs: best.carbs, fat: best.fat }
    : DEFAULT_GOALS;
}
