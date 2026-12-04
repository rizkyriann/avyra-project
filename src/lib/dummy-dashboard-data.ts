import type { DashboardStatistics } from "@/lib/services/statistics";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

export const dummyDashboardData: DashboardStatistics = {
  today: {
    date: daysAgo(0),
    totals: {
      calories: 1850,
      protein: 120,
      carbs: 220,
      fat: 65,
      fiber: 28,
      sugar: 45,
      sodium: 1200,
    },
    mealCount: 3,
  },
  last7Days: {
    days: [
      {
        date: daysAgo(6),
        totals: {
          calories: 2100,
          protein: 130,
          carbs: 240,
          fat: 70,
          fiber: 25,
          sugar: 50,
          sodium: 1400,
        },
      },
      {
        date: daysAgo(5),
        totals: {
          calories: 1650,
          protein: 100,
          carbs: 190,
          fat: 60,
          fiber: 30,
          sugar: 40,
          sodium: 1100,
        },
      },
      {
        date: daysAgo(4),
        totals: {
          calories: 2200,
          protein: 140,
          carbs: 250,
          fat: 75,
          fiber: 22,
          sugar: 55,
          sodium: 1500,
        },
      },
      {
        date: daysAgo(3),
        totals: {
          calories: 1780,
          protein: 115,
          carbs: 200,
          fat: 62,
          fiber: 26,
          sugar: 42,
          sodium: 1250,
        },
      },
      {
        date: daysAgo(2),
        totals: {
          calories: 1950,
          protein: 125,
          carbs: 215,
          fat: 68,
          fiber: 29,
          sugar: 48,
          sodium: 1300,
        },
      },
      {
        date: daysAgo(1),
        totals: {
          calories: 1900,
          protein: 118,
          carbs: 210,
          fat: 66,
          fiber: 27,
          sugar: 44,
          sodium: 1280,
        },
      },
      {
        date: daysAgo(0),
        totals: {
          calories: 1850,
          protein: 120,
          carbs: 220,
          fat: 65,
          fiber: 28,
          sugar: 45,
          sodium: 1200,
        },
      },
    ],
    average: {
      calories: 1920,
      protein: 121,
      carbs: 218,
      fat: 67,
      fiber: 27,
      sugar: 46,
      sodium: 1290,
    },
  },
  recent: [
    {
      id: "rec-001",
      type: "FOOD" as const,
      name: "Gado-gado",
      calories: 310,
      protein: 10,
      carbs: 25,
      fat: 20,
      lastLogged: daysAgo(0),
    },
    {
      id: "rec-002",
      type: "FOOD" as const,
      name: "Sop Buntut",
      calories: 380,
      protein: 28,
      carbs: 10,
      fat: 26,
      lastLogged: daysAgo(1),
    },
    {
      id: "rec-003",
      type: "FOOD" as const,
      name: "Pecel Lele",
      calories: 340,
      protein: 30,
      carbs: 8,
      fat: 22,
      lastLogged: daysAgo(2),
    },
    {
      id: "rec-004",
      type: "FOOD" as const,
      name: "Tumis Kangkung",
      calories: 95,
      protein: 4,
      carbs: 8,
      fat: 6,
      lastLogged: daysAgo(3),
    },
  ],
  goalProgress: {
    currentStreak: 7,
    targetDays: 10,
  },
};
