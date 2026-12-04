"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Button3D } from "react-3d-button";
import { Plus, Utensils, Coffee, Apple, CookingPot } from "lucide-react";
import type { DashboardStatistics } from "@/lib/services/statistics";

interface MealLog {
  mealType: string;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null;
}

interface DailyMealLogProps {
  profileId: string;
  today: DashboardStatistics["today"];
  onAddMeal?: () => void;
  refreshTrigger: number;
}

const MEAL_SECTIONS = [
  {
    id: "breakfast",
    label: "Breakfast",
    description: "Start your day with the energy your body needs.",
    icon: Coffee,
    mealType: "BREAKFAST",
  },
  {
    id: "lunch",
    label: "Lunch",
    description: "Refuel your body to stay productive all day.",
    icon: Utensils,
    mealType: "LUNCH",
  },
  {
    id: "dinner",
    label: "Dinner",
    description: "End your day with a balanced and nourishing meal.",
    icon: CookingPot,
    mealType: "DINNER",
  },
  {
    id: "snack",
    label: "Snack",
    description: "Healthy snacks help keep your energy steady.",
    icon: Apple,
    mealType: "SNACK",
  },
];

export function DailyMealLog({ profileId, today, onAddMeal, refreshTrigger }: DailyMealLogProps) {
  const [meals, setMeals] = useState<MealLog[]>([]);

  useEffect(() => {
    if (!profileId || !today.date) return;
    fetch(`/api/v1/meal-logs?profileId=${profileId}&date=${today.date}`)
      .then((res) => res.json())
      .then((data) => setMeals(data.meals || []))
      .catch(() => {});
  }, [profileId, today.date, refreshTrigger]);

  const mealTotals = Object.fromEntries(meals.map((m) => [m.mealType, m.totals?.calories ?? 0]));

  return (
    <Card
      data-tour="dashboard-meal"
      className="ring-muted/50 border-muted col-span-1 flex flex-col border-2 shadow-lg ring-2"
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Today&apos;s Log</CardTitle>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {today.mealCount === 0
                ? "Nothing logged yet"
                : `${today.mealCount} ${today.mealCount === 1 ? "meal" : "meals"} logged today`}
            </p>
          </div>
          <Button variant="ghost" size="sm" className="text-xs" onClick={onAddMeal}>
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        {today.mealCount > 0 ? (
          <ul className="mb-2 space-y-3">
            {MEAL_SECTIONS.map((section) => {
              const calories = mealTotals[section.mealType] ?? 0;
              return (
                <li key={section.id} className="flex items-center gap-3">
                  <div
                    className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                    aria-hidden="true"
                  >
                    <section.icon className="text-muted-foreground h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold">{section.label}</h3>
                    <p className="text-muted-foreground truncate text-[10px] leading-tight">
                      {section.description}
                    </p>
                  </div>
                  <span className="text-sm font-bold tabular-nums">
                    {calories > 0 ? `${calories.toFixed(0)} kcal` : "-"}
                  </span>
                  <svg
                    className="text-muted-foreground h-4 w-4 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-2">
              <Utensils className="text-muted-foreground h-8 w-8" />
            </div>
            <p className="text-muted-foreground text-xs">No meals logged today</p>
            <p className="text-muted-foreground mt-1 text-[10px]">
              Start by adding your first meal
            </p>
          </div>
        )}

        <div data-tour="dashboard-add-meal" className="mt-6">
          <Button3D
            type="success"
            size="md"
            rounded="lg"
            onPress={onAddMeal}
            before={<Plus className="size-4" aria-hidden="true" />}
            className="nutrilog-3d-button w-full"
          >
            Add Meal
          </Button3D>
        </div>
      </CardContent>
    </Card>
  );
}
