"use client";

import { AlertTriangle, CheckCircle2, Circle, Flame } from "lucide-react";

interface CalorieProgressProps {
  totalCalories: number;
  calorieGoal: number;
  breakfastProtein: number;
  lunchProtein: number;
  dinnerProtein: number;
  snackProtein: number;
  breakfastCarbs: number;
  lunchCarbs: number;
  dinnerCarbs: number;
  snackCarbs: number;
  breakfastFat: number;
  lunchFat: number;
  dinnerFat: number;
  snackFat: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
}

export function CalorieProgress({
  totalCalories,
  calorieGoal,
  breakfastProtein,
  lunchProtein,
  dinnerProtein,
  snackProtein,
  breakfastCarbs,
  lunchCarbs,
  dinnerCarbs,
  snackCarbs,
  breakfastFat,
  lunchFat,
  dinnerFat,
  snackFat,
  proteinGoal,
  carbsGoal,
  fatGoal,
}: CalorieProgressProps) {
  const caloriePercentage = calorieGoal > 0 ? (totalCalories / calorieGoal) * 100 : 0;
  const totalProtein = breakfastProtein + lunchProtein + dinnerProtein + snackProtein;
  const totalCarbs = breakfastCarbs + lunchCarbs + dinnerCarbs + snackCarbs;
  const totalFat = breakfastFat + lunchFat + dinnerFat + snackFat;
  const proteinPercentage = proteinGoal > 0 ? Math.min((totalProtein / proteinGoal) * 100, 100) : 0;
  const carbsPercentage = carbsGoal > 0 ? Math.min((totalCarbs / carbsGoal) * 100, 100) : 0;
  const fatPercentage = fatGoal > 0 ? Math.min((totalFat / fatGoal) * 100, 100) : 0;

  const status =
    totalCalories === 0
      ? {
          label: "No meals logged",
          icon: Circle,
          className: "text-muted-foreground bg-muted/60",
        }
      : caloriePercentage >= 90 && caloriePercentage <= 110
        ? {
            label: "On track",
            icon: CheckCircle2,
            className: "text-success bg-success/10",
          }
        : caloriePercentage >= 75 && caloriePercentage <= 125
          ? {
              label: "Slightly off target",
              icon: AlertTriangle,
              className: "text-warning bg-warning/15",
            }
          : {
              label: "Outside target",
              icon: AlertTriangle,
              className: "text-destructive bg-destructive/10",
            };
  const StatusIcon = status.icon;

  const macroProgress = [
    { label: "Protein", value: totalProtein, percentage: proteinPercentage, color: "bg-primary" },
    { label: "Carbs", value: totalCarbs, percentage: carbsPercentage, color: "bg-accent" },
    { label: "Fat", value: totalFat, percentage: fatPercentage, color: "bg-secondary" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Flame className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-muted-foreground text-[10px] font-bold tracking-[0.12em] uppercase">
              Calorie progress
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-primary text-2xl font-bold tabular-nums">
                {Math.round(totalCalories)}
              </span>
              <span className="text-muted-foreground text-sm">
                / {Math.round(calorieGoal)} kcal
              </span>
            </div>
          </div>
        </div>
        <span
          className={`${status.className} inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold`}
        >
          <StatusIcon className="size-3.5" aria-hidden="true" />
          {status.label}
        </span>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground text-[10px] font-medium uppercase">
            Daily target
          </span>
          <span className="text-primary text-xs font-bold tabular-nums">
            {Math.round(Math.min(caloriePercentage, 100))}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Daily calorie progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(Math.max(caloriePercentage, 0), 100)}
          className="bg-muted h-3 w-full overflow-hidden rounded-full"
        >
          <div
            className="bg-primary h-full rounded-full transition-[width] duration-300"
            style={{ width: `${Math.min(Math.max(caloriePercentage, 0), 100)}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {macroProgress.map((macro) => (
          <div key={macro.label} className="bg-muted/20 border-border/70 rounded-lg border p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-muted-foreground text-[10px] font-bold uppercase">
                {macro.label}
              </span>
              <span className="text-foreground text-xs font-semibold tabular-nums">
                {Math.round(macro.value)}g
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`${macro.label} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={macro.percentage}
              className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
            >
              <div
                className={`${macro.color} h-full rounded-full`}
                style={{ width: `${macro.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
