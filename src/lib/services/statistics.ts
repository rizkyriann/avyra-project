// lib/services/statistics.ts
import { prisma } from "@/lib/db/prisma";
import { startOfUtcDay, getAppDateOnly } from "@/lib/utils/date";
import type { NutritionSnapshot } from "./nutrition";

const STREAK_GOAL_DAYS = 10;

/**
 * Statistics service — PRD Section 10 & 14:
 * Aggregate nutrition data untuk dashboard:
 * - Today's totals
 * - Last 7 days summary
 * - Recent foods (last 14 days)
 */

export interface FoodItem {
  id: string;
  type: "FOOD" | "RECIPE";
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DashboardStatistics {
  today: {
    date: string;
    totals: NutritionSnapshot;
    mealCount: number;
  };
  last7Days: {
    days: Array<{
      date: string;
      totals: NutritionSnapshot;
    }>;
    average: NutritionSnapshot;
  };
  recent: Array<FoodItem & { lastLogged: string }>;
  goalProgress: {
    currentStreak: number;
    targetDays: number;
  };
}

/**
 * Helper: format date ke ISO string (YYYY-MM-DD)
 */
function dateToISO(date: Date): string {
  return date.toISOString().split("T")[0];
}

/**
 * Helper: aggregate nutrition dari array items
 */
function aggregateNutrition(
  items: Array<{
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  }>,
): NutritionSnapshot {
  if (items.length === 0) {
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    };
  }

  return items.reduce(
    (acc, item) => ({
      calories: Math.round((acc.calories + item.calories) * 100) / 100,
      protein: Math.round((acc.protein + item.protein) * 100) / 100,
      carbs: Math.round((acc.carbs + item.carbs) * 100) / 100,
      fat: Math.round((acc.fat + item.fat) * 100) / 100,
      fiber: Math.round((acc.fiber + item.fiber) * 100) / 100,
      sugar: Math.round((acc.sugar + item.sugar) * 100) / 100,
      sodium: Math.round((acc.sodium + item.sodium) * 100) / 100,
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    },
  );
}

/**
 * Helper: hitung average nutrition
 */
function averageNutrition(totals: NutritionSnapshot[], count: number): NutritionSnapshot {
  const sum = aggregateNutrition(totals);
  if (count === 0) return sum;
  return {
    calories: Math.round((sum.calories / count) * 100) / 100,
    protein: Math.round((sum.protein / count) * 100) / 100,
    carbs: Math.round((sum.carbs / count) * 100) / 100,
    fat: Math.round((sum.fat / count) * 100) / 100,
    fiber: Math.round((sum.fiber / count) * 100) / 100,
    sugar: Math.round((sum.sugar / count) * 100) / 100,
    sodium: Math.round((sum.sodium / count) * 100) / 100,
  };
}

/**
 * Fetch dashboard statistics untuk profile tertentu
 */
export async function getDashboardStatistics(profileId: string, userId: string): Promise<DashboardStatistics> {
  const today = startOfUtcDay(getAppDateOnly());

  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

  const fourteenDaysAgo = new Date(today);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 14);

  // Fetch today's meals
  const todayMeals = await prisma.mealLog.findMany({
    where: {
      profileId,
      date: today,
    },
    include: {
      items: {
        select: {
          calories: true,
          protein: true,
          carbs: true,
          fat: true,
          fiber: true,
          sugar: true,
          sodium: true,
        },
      },
    },
  });

  const todayItems = todayMeals.flatMap((m) => m.items);
  const todayTotals = aggregateNutrition(todayItems);

  // Fetch last 7 days meals
  const last7Days = await prisma.mealLog.findMany({
    where: {
      profileId,
      date: {
        gte: sevenDaysAgo,
        lte: today,
      },
    },
    include: {
      items: {
        select: {
          calories: true,
          protein: true,
          carbs: true,
          fat: true,
          fiber: true,
          sugar: true,
          sodium: true,
        },
      },
    },
    orderBy: { date: "asc" },
  });

  // Group by date & aggregate
  const byDate = new Map<string, NutritionSnapshot>();
  last7Days.forEach((ml) => {
    const dateKey = dateToISO(ml.date);
    const items = ml.items;
    const existing = byDate.get(dateKey) || {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    };
    const totals = aggregateNutrition([existing, ...items]);
    byDate.set(dateKey, totals);
  });

  const dayStats = Array.from(byDate.entries())
    .map(([date, totals]) => ({ date, totals }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const last7Totals = Array.from(byDate.values());
  const last7Average = averageNutrition(last7Totals, byDate.size);

  // Count consecutive calendar days with at least one logged meal.
  const streakMealLogs = await prisma.mealLog.findMany({
    where: {
      profileId,
      date: { lte: today },
      items: { some: {} },
    },
    select: { date: true },
    orderBy: { date: "desc" },
  });
  const loggedDates = new Set(streakMealLogs.map((mealLog) => dateToISO(mealLog.date)));
  let currentStreak = 0;
  const streakDate = new Date(today);

  while (loggedDates.has(dateToISO(streakDate))) {
    currentStreak += 1;
    streakDate.setUTCDate(streakDate.getUTCDate() - 1);
  }

  // Fetch recent foods/recipes (last 14 days, unique, top 10)
  const recentMeals = await prisma.mealLog.findMany({
    where: {
      profileId,
      date: {
        gte: fourteenDaysAgo,
        lte: today,
      },
    },
    include: {
      items: {
        include: {
          food: {
            select: {
              id: true,
              name: true,
              calories: true,
              protein: true,
              carbs: true,
              fat: true,
            },
          },
          recipe: {
            select: {
              id: true,
              name: true,
              caloriesPer100g: true,
              proteinPer100g: true,
              carbsPer100g: true,
              fatPer100g: true,
            },
          },
        },
      },
    },
    orderBy: { date: "desc" },
  });

  // Group by composite key (foodId, recipeId) & get latest date
  const foodMap = new Map<
    string,
    FoodItem & { lastLogged: string }
  >();

  recentMeals.forEach((ml) => {
    ml.items.forEach((item) => {
      // Generate composite key for deduplication
      const key = `${item.foodId || ""}-${item.recipeId || ""}`;

      if (!foodMap.has(key)) {
        if (item.foodId && item.food) {
          foodMap.set(key, {
            id: item.food.id,
            type: "FOOD" as const,
            name: item.food.name,
            calories: item.food.calories,
            protein: item.food.protein,
            carbs: item.food.carbs,
            fat: item.food.fat,
            lastLogged: dateToISO(ml.date),
          });
        } else if (item.recipeId && item.recipe) {
          foodMap.set(key, {
            id: item.recipe.id,
            type: "RECIPE" as const,
            name: item.recipe.name,
            calories: item.recipe.caloriesPer100g,
            protein: item.recipe.proteinPer100g,
            carbs: item.recipe.carbsPer100g,
            fat: item.recipe.fatPer100g,
            lastLogged: dateToISO(ml.date),
          });
        }
      }
    });
  });

  const recents = Array.from(foodMap.values())
    .sort((a, b) => b.lastLogged.localeCompare(a.lastLogged))
    .slice(0, 10);

  return {
    today: {
      date: dateToISO(today),
      totals: todayTotals,
      mealCount: todayMeals.length,
    },
    last7Days: {
      days: dayStats,
      average: last7Average,
    },
    recent: recents,
    goalProgress: {
      currentStreak,
      targetDays: STREAK_GOAL_DAYS,
    },
  };
}
