"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell } from "recharts";
import { PieChart as PieChartIcon, Flame, Leaf, Wheat, Droplets, Salad } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { NutritionSnapshot } from "@/lib/services/nutrition";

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

const MACRO_GOALS = {
  calories: 2000,
  protein: 150,
  carbs: 200,
  fat: 65,
  fiber: 30,
};

interface MacroBar {
  name: string;
  label: string;
  icon: React.ReactNode;
  value: number;
  goal: number;
  unit: string;
  color: string;
}

interface WeeklySummaryDemoProps {
  average: NutritionSnapshot;
}

export function WeeklySummaryDemo({ average }: WeeklySummaryDemoProps) {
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

  const hasData = totalCalories > 0;

  const macroBars: MacroBar[] = [
    {
      name: "calories",
      label: "Calories",
      icon: <Flame className="h-4 w-4 text-orange-500" />,
      value: totalCalories,
      goal: MACRO_GOALS.calories,
      unit: "kcal",
      color: "bg-orange-400",
    },
    {
      name: "protein",
      label: "Protein",
      icon: <Leaf className="h-4 w-4 text-green-600" />,
      value: Math.round(average.protein),
      goal: MACRO_GOALS.protein,
      unit: "g",
      color: "bg-green-600",
    },
    {
      name: "carbs",
      label: "Carbs",
      icon: <Wheat className="h-4 w-4 text-yellow-500" />,
      value: Math.round(average.carbs),
      goal: MACRO_GOALS.carbs,
      unit: "g",
      color: "bg-yellow-400",
    },
    {
      name: "fat",
      label: "Fat",
      icon: <Droplets className="h-4 w-4 text-lime-500" />,
      value: Math.round(average.fat),
      goal: MACRO_GOALS.fat,
      unit: "g",
      color: "bg-lime-500",
    },
    {
      name: "fiber",
      label: "Fiber",
      icon: <Salad className="h-4 w-4 text-emerald-500" />,
      value: Math.round(average.fiber),
      goal: MACRO_GOALS.fiber,
      unit: "g",
      color: "bg-emerald-500",
    },
  ];

  if (!hasData) {
    return (
      <Card className="ring-muted/50 border-muted border-2 shadow-lg ring-2 lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Weekly Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-2">
              <PieChartIcon className="text-muted-foreground h-8 w-8" />
            </div>
            <p className="text-muted-foreground text-xs">No meal data this week</p>
            <p className="text-muted-foreground mt-1 text-[10px]">
              Log meals to see your weekly summary
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="ring-muted/50 border-muted border-2 shadow-lg ring-2 lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-base">Weekly Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4 lg:flex-row lg:gap-8">
          <div className="flex flex-shrink-0 flex-col items-center">
            <div className="relative h-52 w-52 sm:h-56 sm:w-56 xl:h-64 xl:w-64">
              <ChartContainer
                config={chartConfig}
                className="h-full w-full"
                role="img"
                aria-label={`Weekly macro distribution: protein, carbs, and fat. Average ${totalCalories} kcal per day.`}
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
                <div className="text-muted-foreground text-xs">Avg Daily</div>
                <div className="text-3xl font-bold">{totalCalories}</div>
                <div className="text-muted-foreground text-xs">kcal</div>
              </div>
            </div>
            <div className="mt-1 flex justify-center gap-4">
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

          <div className="w-full flex-1 space-y-1.5">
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
      </CardContent>
    </Card>
  );
}
