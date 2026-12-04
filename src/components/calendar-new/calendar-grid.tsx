"use client";

import {
  Angry,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Frown,
  SmilePlus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getGoalForDate, type NutritionGoalVersion } from "./goals";

interface DayData {
  date: string;
  mealCount: number;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  } | null;
}

interface CalendarGridProps {
  profileId: string;
  currentDate: Date;
  selectedDate: number;
  onSelectDate: (day: number) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  loading: boolean;
  monthDayData: Record<string, DayData>;
  goals: NutritionGoalVersion[];
}

export function CalendarGrid({
  currentDate,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  loading,
  monthDayData,
  goals,
}: CalendarGridProps) {
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const monthDays = getMonthDays(currentDate);

  function getStatusColor(day: number): "success" | "warning" | "error" | "neutral" {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayData = monthDayData[dateStr];

    if (!dayData || !dayData.totals) return "neutral";

    const calories = dayData.totals.calories;
    const goalForDay = getGoalForDate(goals, dateStr);

    if (!goalForDay.calories) return "neutral";

    const percentage = (calories / goalForDay.calories) * 100;

    if (percentage >= 90 && percentage <= 110) {
      return "success";
    } else if ((percentage >= 75 && percentage < 90) || (percentage > 110 && percentage <= 125)) {
      return "warning";
    } else {
      return "error";
    }
  }

  function getStatusIndicatorColor(status: string) {
    switch (status) {
      case "success":
        return "bg-green-500";
      case "warning":
        return "bg-yellow-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-muted";
    }
  }

  function getStatusLabel(status: ReturnType<typeof getStatusColor>): string {
    switch (status) {
      case "success":
        return "On target";
      case "warning":
        return "Mild variance";
      case "error":
        return "Significant variance";
      default:
        return "No logs";
    }
  }

  return (
    <Card className="border-2 border-muted bg-card text-foreground flex h-150 flex-col rounded-xl py-0 shadow-lg ring-2 ring-muted/50 max-lg:h-auto max-sm:[--card-spacing:1rem] xl:col-span-6">
      <CardHeader className="border-primary bg-primary text-primary-foreground flex flex-col gap-2 rounded-t-xl border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <CalendarDays className="size-3.5" aria-hidden="true" />
          </span>
          <CardTitle className="text-primary-foreground text-sm font-bold tracking-[0.08em] uppercase">
            Monthly calendar
          </CardTitle>
        </div>

        <div className="flex items-center gap-2">
          <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit rounded-full border px-2 py-1 text-[11px] font-bold tracking-[0.08em] uppercase">
            {currentDate.toLocaleDateString("en-US", {
              month: "short",
              year: "numeric",
            })}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Previous month"
              className="text-primary-foreground hover:bg-primary-foreground/15 border-primary/30 flex size-7 items-center justify-center rounded-lg border transition-colors max-sm:size-11"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Next month"
              className="text-primary-foreground hover:bg-primary-foreground/15 border-primary/30 flex size-7 items-center justify-center rounded-lg border transition-colors max-sm:size-11"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="bg-card min-h-0 flex-1 p-3">
        {loading ? (
          <div className="animate-pulse" aria-label="Loading calendar">
            <div className="mb-5 grid grid-cols-7 gap-0.5 rounded-sm">
              {dayLabels.map((label) => (
                <div key={label} className="py-2">
                  <div className="bg-muted mx-auto h-3 w-8 rounded" />
                </div>
              ))}
              {Array.from({ length: 42 }).map((_, index) => (
                <div key={index} className="aspect-square">
                  <div className="bg-muted h-full w-full rounded-md" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-full overflow-y-auto max-lg:h-auto max-lg:overflow-visible">
            <div className="mb-5 grid grid-cols-7 gap-0.5 rounded-sm">
              {dayLabels.map((label) => (
                <div
                  key={label}
                  className="text-muted-foreground py-2 text-center text-xs font-semibold uppercase"
                >
                  {label}
                </div>
              ))}

              {monthDays.map((day, index) => (
                <div key={index}>
                  {day ? (
                    <button
                      onClick={() => onSelectDate(day)}
                      aria-label={`${day} ${getStatusColor(day) === "neutral" ? "" : `— ${getStatusLabel(getStatusColor(day))}`}`.trim()}
                      className={cn(
                        "border-border/40 flex aspect-square w-full flex-col items-center justify-center rounded-md border transition-all",
                        selectedDate === day
                          ? "rounded-md border-2 border-primary bg-primary/10 shadow-lg"
                          : "cursor-pointer hover:bg-muted",
                      )}
                    >
                      <span className="text-sm font-medium">{day}</span>
                      {getStatusColor(day) !== "neutral" && (
                        <div
                          className={cn(
                            "mt-0.5 h-1 w-4 rounded-full",
                            getStatusIndicatorColor(getStatusColor(day)),
                          )}
                        />
                      )}
                    </button>
                  ) : (
                    <div className="aspect-square" />
                  )}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-nowrap items-center justify-center gap-4 text-sm max-sm:justify-start max-sm:gap-2 max-sm:overflow-x-auto max-sm:text-xs">
              {[
                {
                  icon: SmilePlus,
                  bg: "bg-green-500",
                  iconClass: "text-white",
                  label: "On target",
                  mobileLabel: "Target",
                },
                {
                  icon: Frown,
                  bg: "bg-yellow-500",
                  iconClass: "text-white",
                  label: "Mild variance",
                  mobileLabel: "Mild",
                },
                {
                  icon: Angry,
                  bg: "bg-red-500",
                  iconClass: "text-white",
                  label: "Significant variance",
                  mobileLabel: "Significant",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex shrink-0 items-center gap-1 text-center font-semibold"
                    title={item.label}
                  >
                    <div
                      className={`flex aspect-square h-5.5 w-5.5 items-center justify-center rounded-sm p-0.5 ${item.bg}`}
                    >
                      <Icon className={`h-3 w-3 ${item.iconClass}`} />
                    </div>
                    <span className="text-muted-foreground sm:hidden">{item.mobileLabel}</span>
                    <span className="text-muted-foreground hidden sm:inline">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function getMonthDays(date: Date): (number | null)[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const days: (number | null)[] = [];

  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    days.push(null);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return days;
}
