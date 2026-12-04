"use client";

import { Droplets } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const chartData = [
  { day: "Mon", glasses: 6, goal: 8 },
  { day: "Tue", glasses: 8, goal: 8 },
  { day: "Wed", glasses: 5, goal: 8 },
  { day: "Thu", glasses: 7, goal: 8 },
  { day: "Fri", glasses: 4, goal: 8 },
  { day: "Sat", glasses: 9, goal: 8 },
  { day: "Sun", glasses: 3, goal: 8 },
];

const chartConfig = {
  glasses: {
    label: "Glasses",
    color: "#3b82f6",
  },
  goal: {
    label: "Goal",
    color: "#e0e7ff",
  },
} satisfies ChartConfig;

export function WaterIntakePlaceholder() {
  const totalGlasses = chartData.reduce((sum, d) => sum + d.glasses, 0);
  const avgGlasses = Math.round(totalGlasses / chartData.length);

  return (
    <Card className="col-span-1 shadow-lg ring-2 ring-muted/50 border-2 border-muted">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            <CardTitle className="text-base">Water Intake</CardTitle>
          </div>
          <span className="text-muted-foreground text-xs">Avg {avgGlasses}/day</span>
        </div>
      </CardHeader>
      <CardContent className="flex h-full flex-col justify-center px-0">
        <ChartContainer config={chartConfig} className="h-48 w-full pr-2">
          <BarChart data={chartData} barGap={2}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={4} fontSize={10} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              fontSize={10}
              domain={[0, 10]}
            />
            <ChartTooltip
              content={<ChartTooltipContent formatter={(value) => `${value} glasses`} />}
            />
            <Bar dataKey="goal" fill="var(--color-goal)" radius={[2, 2, 0, 0]} />
            <Bar dataKey="glasses" fill="var(--color-glasses)" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ChartContainer>
        <div className="mt-2 flex justify-center gap-4 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[#3b82f6]" />
            <span className="text-muted-foreground">Glasses</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[#e0e7ff]" />
            <span className="text-muted-foreground">Goal (8)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
