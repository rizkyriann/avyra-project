"use client";

import { useDateFormatter } from "@react-aria/i18n";
import { useEffect, useState } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
const MEAL_LABELS = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

interface MealItem {
  id: string;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface ApiItem {
  id: string;
  foodId: string | null;
  recipeId: string | null;
  quantityGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  food?: { name: string } | null;
  recipe?: { name: string } | null;
}

interface ApiMeal {
  id: string;
  mealType: string;
  items: ApiItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null;
}

interface MealLogSection {
  mealType: (typeof MEAL_TYPES)[number];
  items: MealItem[];
  subtotal: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

interface DayViewDialogProps {
  profileId: string;
  selectedDate: string | null;
  onOpenChange: (open: boolean) => void;
  onMealUpdated: () => void;
}

export default function DayViewDialog({
  profileId,
  selectedDate,
  onOpenChange,
  onMealUpdated,
}: DayViewDialogProps) {
  const dateFormatter = useDateFormatter({ dateStyle: "full" });
  const [mealSections, setMealSections] = useState<MealLogSection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dailyTotals, setDailyTotals] = useState({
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

  const isOpen = !!selectedDate;

  const processMealLogs = (meals: ApiMeal[]) => {
    const sections: MealLogSection[] = MEAL_TYPES.map((mealType) => ({
      mealType,
      items: [],
      subtotal: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    }));

    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };

    meals.forEach((meal) => {
      const sectionIdx = MEAL_TYPES.indexOf(meal.mealType as (typeof MEAL_TYPES)[number]);
      if (sectionIdx === -1) return;

      meal.items.forEach((item) => {
        const mealItem: MealItem = {
          id: item.id,
          foodName: item.food?.name || item.recipe?.name || "Unknown",
          quantity: item.quantityGrams,
          unit: "g",
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
        };

        sections[sectionIdx].items.push(mealItem);
        sections[sectionIdx].subtotal.calories += mealItem.calories;
        sections[sectionIdx].subtotal.protein += mealItem.protein;
        sections[sectionIdx].subtotal.carbs += mealItem.carbs;
        sections[sectionIdx].subtotal.fat += mealItem.fat;

        totals.calories += mealItem.calories;
        totals.protein += mealItem.protein;
        totals.carbs += mealItem.carbs;
        totals.fat += mealItem.fat;
      });
    });

    setMealSections(sections);
    setDailyTotals(totals);
  };

  const fetchDayData = async () => {
    if (!selectedDate) return;

    try {
      setIsLoading(true);

      // Fetch meal logs for the day
      const logsRes = await fetch(`/api/v1/meal-logs?profileId=${profileId}&date=${selectedDate}`);
      if (!logsRes.ok) throw new Error("Failed to fetch meal logs");
      const logsData = await logsRes.json();

      // Fetch goal that was active on this date
      const goalRes = await fetch(`/api/v1/goals?profileId=${profileId}&date=${selectedDate}`);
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

      processMealLogs(logsData.meals);
    } catch (error) {
      console.error("Failed to fetch day data:", error);
      toast.error("Failed to load day data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchDayData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const getStatusColor = (actual: number, goalValue: number) => {
    const percentage = (actual / goalValue) * 100;
    if (percentage >= 90 && percentage <= 110) return "text-green-600";
    if ((percentage >= 75 && percentage < 90) || (percentage > 110 && percentage <= 125))
      return "text-yellow-600";
    return "text-red-600";
  };

  const handleDeleteMeal = async (mealItemId: string) => {
    try {
      const res = await fetch(`/api/v1/meal-logs/item/${mealItemId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete meal");

      toast.success("Meal deleted");
      fetchDayData();
      onMealUpdated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-sm:max-h-[calc(100dvh-1rem)] max-sm:w-[calc(100vw-1rem)] max-sm:overflow-hidden max-sm:p-4">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {selectedDate ? dateFormatter.format(new Date(selectedDate)) : "Day View"}
          </DialogTitle>
          <DialogDescription>View and manage your meals for this day</DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Meal Sections */}
              <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                {mealSections.map((section) => {
                  return (
                    <div
                      key={section.mealType}
                      className="bg-card flex flex-col rounded-lg border p-4"
                    >
                      <div className="mb-3">
                        <h3 className="text-base font-semibold">{MEAL_LABELS[section.mealType]}</h3>
                      </div>

                      {section.items.length > 0 ? (
                        <div className="flex-1 space-y-2">
                          {section.items.map((item) => (
                            <div
                              key={item.id}
                              className="bg-background hover:bg-muted/50 flex items-center justify-between rounded-lg border p-2.5 transition-colors"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium">{item.foodName}</p>
                                <p className="text-muted-foreground text-[10px]">
                                  {item.quantity} {item.unit}
                                </p>
                              </div>
                              <div className="mr-2 flex items-center gap-3 text-[11px]">
                                <div className="text-right">
                                  <p className="font-semibold tabular-nums">
                                    {item.calories.toFixed(0)}
                                  </p>
                                  <p className="text-muted-foreground">cal</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-semibold tabular-nums">
                                    {item.protein.toFixed(1)}
                                  </p>
                                  <p className="text-muted-foreground">p</p>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteMeal(item.id)}
                                className="text-muted-foreground hover:text-destructive h-6 w-6 shrink-0 p-0"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}

                          {/* Section Subtotal */}
                          <div className="bg-muted/30 rounded-lg p-2">
                            <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                              <div>
                                <p className="font-semibold tabular-nums">
                                  {section.subtotal.calories.toFixed(0)}
                                </p>
                                <p className="text-muted-foreground">cal</p>
                              </div>
                              <div>
                                <p className="font-semibold tabular-nums">
                                  {section.subtotal.protein.toFixed(1)}g
                                </p>
                                <p className="text-muted-foreground">protein</p>
                              </div>
                              <div>
                                <p className="font-semibold tabular-nums">
                                  {section.subtotal.carbs.toFixed(1)}g
                                </p>
                                <p className="text-muted-foreground">carbs</p>
                              </div>
                              <div>
                                <p className="font-semibold tabular-nums">
                                  {section.subtotal.fat.toFixed(1)}g
                                </p>
                                <p className="text-muted-foreground">fat</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-1 items-center justify-center">
                          <p className="text-muted-foreground text-sm">No meals logged</p>
                        </div>
                      )}

                      <div className="mt-3 flex justify-center">
                        <Button size="lg" variant="default" className="gap-1.5">
                          <Plus className="h-3 w-3" />
                          Add Food
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Daily Totals Bar */}
              <div className="bg-card rounded-lg border p-4">
                <div className="mb-4 text-sm font-semibold">Daily Totals vs Goal</div>
                <div className="grid grid-cols-4 gap-4 max-sm:grid-cols-2">
                  {[
                    { value: dailyTotals.calories, goal: goal.calories, unit: "cal", decimals: 0 },
                    {
                      value: dailyTotals.protein,
                      goal: goal.protein,
                      unit: "g protein",
                      decimals: 1,
                    },
                    { value: dailyTotals.carbs, goal: goal.carbs, unit: "g carbs", decimals: 1 },
                    { value: dailyTotals.fat, goal: goal.fat, unit: "g fat", decimals: 1 },
                  ].map((m) => {
                    const pct = m.goal > 0 ? (m.value / m.goal) * 100 : 0;
                    return (
                      <div key={m.unit}>
                        <p
                          className={cn(
                            "text-lg font-bold tabular-nums",
                            getStatusColor(m.value, m.goal),
                          )}
                        >
                          {m.value.toFixed(m.decimals)}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          / {m.goal} {m.unit}
                        </p>
                        <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden rounded-full">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              pct >= 90 && pct <= 110
                                ? "bg-green-500"
                                : pct >= 75 && pct <= 125
                                  ? "bg-yellow-500"
                                  : "bg-red-500",
                            )}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
