"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell } from "recharts";
import { Flame, Leaf, Wheat, Droplets, Salad } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Button3D } from "react-3d-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { NutritionSnapshot } from "@/lib/services/nutrition";
import { ClipboardList, Target } from "lucide-react";
import Link from "next/link";

const chartConfig = {
  protein: {
    label: "Protein",
    color: "#059669",
  },
  carbs: {
    label: "Carbs",
    color: "#fbbf24",
  },
  fat: {
    label: "Fat",
    color: "#a3e635",
  },
} satisfies ChartConfig;

export interface WeeklyGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

interface MacroBar {
  name: string;
  label: string;
  icon: React.ReactNode;
  value: number;
  goal: number;
  unit: string;
  color: string;
}

export type SummaryPeriod = "today" | "week";

interface WeeklySummaryProps {
  average: NutritionSnapshot;
  goal: WeeklyGoals;
  period: SummaryPeriod;
  onPeriodChange: (period: SummaryPeriod) => void;
  profileComplete: boolean;
  hasGoal: boolean;
}

export function WeeklySummary({
  average,
  goal,
  period,
  onPeriodChange,
  profileComplete,
  hasGoal,
}: WeeklySummaryProps) {
  const periodLabel = period === "today" ? "Today" : "Weekly";
  const hasSetup = profileComplete && hasGoal;

  const chartData = useMemo(() => {
    return [
      {
        name: "protein",
        label: "Protein",
        value: Math.round(average.protein * 4),
        fill: "var(--color-protein)",
      },
      {
        name: "carbs",
        label: "Carbs",
        value: Math.round(average.carbs * 4),
        fill: "var(--color-carbs)",
      },
      {
        name: "fat",
        label: "Fat",
        value: Math.round(average.fat * 9),
        fill: "var(--color-fat)",
      },
    ];
  }, [average]);

  const totalCalories = useMemo(() => {
    return Math.round(average.calories);
  }, [average.calories]);

  const macroBars: MacroBar[] = [
    {
      name: "calories",
      label: "Calories",
      icon: <Flame className="h-4 w-4 text-orange-500" />,
      value: totalCalories,
      goal: goal.calories,
      unit: "kcal",
      color: "bg-orange-400",
    },
    {
      name: "protein",
      label: "Protein",
      icon: <Leaf className="h-4 w-4 text-green-600" />,
      value: Math.round(average.protein),
      goal: goal.protein,
      unit: "g",
      color: "bg-green-600",
    },
    {
      name: "carbs",
      label: "Carbs",
      icon: <Wheat className="h-4 w-4 text-yellow-500" />,
      value: Math.round(average.carbs),
      goal: goal.carbs,
      unit: "g",
      color: "bg-yellow-400",
    },
    {
      name: "fat",
      label: "Fat",
      icon: <Droplets className="h-4 w-4 text-lime-500" />,
      value: Math.round(average.fat),
      goal: goal.fat,
      unit: "g",
      color: "bg-lime-500",
    },
    {
      name: "fiber",
      label: "Fiber",
      icon: <Salad className="h-4 w-4 text-emerald-500" />,
      value: Math.round(average.fiber),
      goal: goal.fiber,
      unit: "g",
      color: "bg-emerald-500",
    },
  ];

  return (
    <Card
      data-tour="dashboard-summary"
      className="ring-muted/50 border-muted col-span-2 space-y-1 border-2 shadow-lg ring-2 max-lg:col-span-1 max-sm:[--card-spacing:1rem]"
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base">{periodLabel} Summary</CardTitle>
          <div
            className="bg-muted/60 flex shrink-0 items-center gap-1 rounded-lg p-1"
            role="group"
            aria-label="Summary period"
          >
            {(["today", "week"] as const).map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={period === option ? "default" : "ghost"}
                aria-pressed={period === option}
                onClick={() => onPeriodChange(option)}
                className="h-7 px-2.5 text-xs"
              >
                {option === "today" ? "Today" : "Week"}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!hasSetup ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-4 py-8 text-center">
            <div className="bg-primary/10 text-primary mb-4 flex size-12 items-center justify-center rounded-2xl">
              {profileComplete ? (
                <Target className="size-6" aria-hidden="true" />
              ) : (
                <ClipboardList className="size-6" aria-hidden="true" />
              )}
            </div>
            <h3 className="text-sm font-semibold">
              {profileComplete ? "Set your nutrition goal first" : "Complete your profile first"}
            </h3>
            <p className="text-muted-foreground mt-1 max-w-sm text-xs leading-relaxed">
              {profileComplete
                ? "Create a nutrition goal to see your daily and weekly progress here."
                : "Add your basic details first so your nutrition targets can be calculated accurately."}
            </p>
            <Link href={profileComplete ? "/settings/goals" : "/profiles"}>
              <Button3D type="success" size="lg" rounded="lg" className="nutrilog-3d-button mt-5">
                {profileComplete ? "Set nutrition goals" : "Complete profile"}
              </Button3D>
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-4 space-y-0.5 py-1 max-sm:flex-col">
            <div className="flex shrink-0 flex-col items-center">
              <div className="relative h-64 w-64 max-sm:h-52 max-sm:w-52">
                <ChartContainer
                  config={chartConfig}
                  className="h-full w-full"
                  role="img"
                  aria-label={`${periodLabel} macro distribution: protein, carbs, and fat. ${period === "today" ? "Total" : "Average"} ${totalCalories} kcal.`}
                >
                  <PieChart>
                    <ChartTooltip
                      wrapperStyle={{
                        marginLeft: -5,
                        marginTop: -55,
                        zIndex: 50,
                      }}
                      content={
                        <ChartTooltipContent hideLabel formatter={(value) => `${value} kcal`} />
                      }
                    />
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      startAngle={90}
                      endAngle={450}
                    >
                      {chartData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="absolute top-1/2 left-1/2 z-0 -translate-x-1/2 -translate-y-1/2 text-center">
                  <div className="text-muted-foreground text-xs">
                    {period === "today" ? "Today" : "Avg Daily"}
                  </div>
                  <div className="text-3xl font-bold">{totalCalories}</div>
                  <div className="text-muted-foreground text-xs">kcal</div>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap justify-center gap-4 max-sm:gap-2">
                {chartData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-[10px]">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: chartConfig[entry.name as keyof typeof chartConfig]?.color,
                      }}
                    />
                    <span className="text-muted-foreground">{entry.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-1.5 max-sm:w-full">
              {macroBars.map((item) => {
                const percentage = Math.min(100, (item.value / item.goal) * 100);
                return (
                  <div key={item.name}>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium">
                      <span className="flex items-center gap-2">
                        {item.icon}
                        {item.label}
                      </span>
                      <span className="text-muted-foreground">
                        {item.value} / {item.goal} {item.unit}
                      </span>
                    </div>
                    <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-all ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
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
