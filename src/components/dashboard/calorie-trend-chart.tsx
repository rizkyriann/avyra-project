"use client";

import { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStatistics } from "@/lib/services/statistics";
import { getAppDateOnly, startOfUtcDay } from "@/lib/utils/date";

const chartConfig = {
  calories: {
    label: "Calories",
    color: "#f97316",
  },
} satisfies ChartConfig;

function formatDay(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

interface CalorieTrendChartDemoProps {
  days: DashboardStatistics["last7Days"]["days"];
  goal: number;
}

export function CalorieTrendChartDemo({ days, goal }: CalorieTrendChartDemoProps) {
  const chartData = useMemo(() => {
    const dateMap = new Map(days.map((d) => [d.date, Math.round(d.totals.calories)]));
    const today = startOfUtcDay(getAppDateOnly());

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - (6 - i));
      const dateStr = d.toISOString().split("T")[0];
      return {
        day: formatDay(dateStr),
        calories: dateMap.get(dateStr) ?? 0,
      };
    });
  }, [days]);

  const average = Math.round(
    chartData.reduce((sum, d) => sum + d.calories, 0) / Math.max(chartData.length, 1),
  );

  return (
    <Card className="ring-muted/50 border-muted col-span-1 h-90 border-2 shadow-lg ring-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-500" />
            <CardTitle className="text-base">Calorie Trend</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex h-full flex-col justify-center px-0">
        <ChartContainer
          config={chartConfig}
          className="h-48 w-full pr-2"
          role="img"
          aria-label={`Calorie trend bar chart for the last 7 days. Average ${average} kcal per day, goal ${goal} kcal.`}
        >
          <BarChart data={chartData} barGap={2} barSize={33}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={4} fontSize={10} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              fontSize={10}
              domain={[0, "auto"]}
            />
            <ChartTooltip
              content={<ChartTooltipContent formatter={(value) => `${value} kcal`} />}
            />
            <Bar dataKey="calories" fill="var(--color-calories)" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ChartContainer>
        <div className="mt-2 flex justify-center gap-4 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[#f97316]" />
            <span className="text-muted-foreground">Daily Calories</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[#e0e7ff]" />
            <span className="text-muted-foreground">Goal ({goal})</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
