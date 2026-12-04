"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface DailyTotalsProps {
  profileId: string;
  date: string;
}

function getStatusColor(actual: number, goalValue: number) {
  if (!goalValue) return "text-muted-foreground";
  const percentage = (actual / goalValue) * 100;
  if (percentage >= 90 && percentage <= 110) return "text-green-600";
  if (
    (percentage >= 75 && percentage < 90) ||
    (percentage > 110 && percentage <= 125)
  )
    return "text-yellow-600";
  return "text-red-600";
}

export default function DailyTotalsCard({ profileId, date }: DailyTotalsProps) {
  const [totals, setTotals] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [goal, setGoal] = useState({
    calories: 2000,
    protein: 100,
    carbs: 300,
    fat: 67,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!date) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const mealsRes = await fetch(
          `/api/v1/meal-logs?profileId=${profileId}&date=${date}`
        );
        if (!mealsRes.ok) throw new Error("Failed to fetch meals");
        const mealsData = await mealsRes.json();

        const agg = { calories: 0, protein: 0, carbs: 0, fat: 0 };
        (mealsData.meals ?? []).forEach((meal: { items?: Array<{ calories?: number; protein?: number; carbs?: number; fat?: number }> }) => {
          (meal.items ?? []).forEach((item) => {
            agg.calories += item.calories ?? 0;
            agg.protein += item.protein ?? 0;
            agg.carbs += item.carbs ?? 0;
            agg.fat += item.fat ?? 0;
          });
        });
        setTotals(agg);

        const goalRes = await fetch(
          `/api/v1/goals?profileId=${profileId}&date=${date}`
        );
        if (goalRes.ok) {
          const goalData = await goalRes.json();
          const activeGoal = goalData?.goals?.[0];
          if (activeGoal) {
            setGoal({
              calories: activeGoal.calorieGoal,
              protein: activeGoal.proteinGoal,
              carbs: activeGoal.carbsGoal,
              fat: activeGoal.fatGoal,
            });
          }
        }
      } catch (error) {
        console.error("Failed to fetch daily totals:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [profileId, date]);

  if (isLoading) {
    return (
      <div className="py-6 text-center text-sm text-muted-foreground">
        Loading daily totals...
      </div>
    );
  }

  const metrics: Array<{
    label: string;
    value: number;
    goal: number;
    format: (v: number) => string;
  }> = [
    { label: "cal", value: totals.calories, goal: goal.calories, format: (v) => v.toFixed(0) },
    { label: "g protein", value: totals.protein, goal: goal.protein, format: (v) => `${v.toFixed(1)}g` },
    { label: "g carbs", value: totals.carbs, goal: goal.carbs, format: (v) => `${v.toFixed(1)}g` },
    { label: "g fat", value: totals.fat, goal: goal.fat, format: (v) => `${v.toFixed(1)}g` },
  ];

  return (
    <div className="mt-6 border-t pt-4">
      <p className="mb-3 text-sm font-semibold text-foreground">
        Daily Totals vs Goal — {date}
      </p>
      <div className="grid grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-lg bg-muted/50 p-3">
            <p className={cn("font-bold", getStatusColor(m.value, m.goal))}>
              {m.format(m.value)}
            </p>
            <p className="text-xs text-muted-foreground">
              / {m.goal} {m.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}