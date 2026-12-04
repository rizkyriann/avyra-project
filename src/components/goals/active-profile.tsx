"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent } from "@/components/ui/card";
import { PieChart, Pie, Cell } from "recharts";
import type { Profile } from "./types";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const macroChartConfig = {
  protein: { label: "Protein", color: "#059669" },
  carbs: { label: "Carbs", color: "#fbbf24" },
  fat: { label: "Fat", color: "#a3e635" },
} satisfies ChartConfig;

interface ActiveProfileProps {
  profile: Profile;
  proteinCal: number;
  carbsCal: number;
  fatCal: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  hasGoal: boolean;
}

export function ActiveProfile({
  profile,
  proteinCal,
  carbsCal,
  fatCal,
  calories,
  protein,
  carbs,
  fat,
  hasGoal,
}: ActiveProfileProps) {
  const donutData = [
    { name: "protein", value: proteinCal },
    { name: "carbs", value: carbsCal },
    { name: "fat", value: fatCal },
  ];

  return (
    <section data-tour="goals-profile" className="mb-6">
      <Card className="border-muted ring-muted/50 border-2 shadow-lg ring-2">
        {!hasGoal ? (
          <CardContent className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center">
            <div className="bg-primary/10 text-primary mb-4 flex size-14 items-center justify-center rounded-2xl">
              <ClipboardCheck className="size-7" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold">No nutrition goal yet</h2>
            <p className="text-muted-foreground mt-1 max-w-md text-sm leading-relaxed">
              Click <span className="text-foreground font-semibold">Suggest targets</span> in Smart
              Suggestion to get a starting point for your daily goal.
            </p>
            <Link
              href="#smart-suggestion"
              className={cn(buttonVariants({ size: "sm" }), "mt-5 gap-1.5")}
            >
              Go to Smart Suggestion
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </CardContent>
        ) : (
          <CardContent className="flex flex-col items-center gap-6 p-1 md:flex-row">
            <div className="flex w-full flex-col items-center md:w-1/3">
              <div className="relative h-48 w-48">
                <ChartContainer
                  config={macroChartConfig}
                  className="h-full w-full"
                  role="img"
                  aria-label={`Macro breakdown donut chart for ${profile.name}: protein ${protein}g, carbs ${carbs}g, fat ${fat}g.`}
                >
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          hideLabel
                          formatter={(value) => `${Number(value).toLocaleString("en-US")} kcal`}
                        />
                      }
                    />
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      startAngle={90}
                      endAngle={450}
                    >
                      <Cell fill={macroChartConfig.protein.color} />
                      <Cell fill={macroChartConfig.carbs.color} />
                      <Cell fill={macroChartConfig.fat.color} />
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-center">
                  <p className="text-primary text-2xl font-bold">
                    {Math.round(calories).toLocaleString("en-US")}
                  </p>
                  <p className="text-muted-foreground text-[10px]">Daily kcal target (goal)</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-4">
                <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-[#059669]" />
                  Protein
                </span>
                <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-[#fbbf24]" />
                  Carbs
                </span>
                <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-[#a3e635]" />
                  Fat
                </span>
              </div>
            </div>
            <div className="grow space-y-4 pr-7">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-foreground text-base font-semibold">
                    Active Profile: {profile.name}
                  </h3>
                  <p className="text-muted-foreground text-xs">Last updated — current session</p>
                </div>
                <span className="text-primary bg-muted rounded-full px-3 py-1 text-xs font-medium">
                  Current Plan
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Card className="border-muted ring-muted/50 border-2 shadow-lg ring-2">
                  <CardContent className="py-2">
                    <p className="text-muted-foreground text-[10px] font-medium uppercase">
                      Calories
                    </p>
                    <p className="text-primary text-xl font-bold">
                      {calories}{" "}
                      <span className="text-muted-foreground text-xs font-normal">kcal</span>
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-muted ring-muted/50 border-2 shadow-lg ring-2">
                  <CardContent className="py-2">
                    <p className="text-muted-foreground text-[10px] font-medium uppercase">
                      Protein
                    </p>
                    <p className="text-secondary text-xl font-bold">
                      {protein} <span className="text-muted-foreground text-xs font-normal">g</span>
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-muted ring-muted/50 border-2 shadow-lg ring-2">
                  <CardContent className="py-2">
                    <p className="text-muted-foreground text-[10px] font-medium uppercase">Carbs</p>
                    <p className="text-foreground text-xl font-bold">
                      {carbs} <span className="text-muted-foreground text-xs font-normal">g</span>
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-muted ring-muted/50 border-2 shadow-lg ring-2">
                  <CardContent className="py-2">
                    <p className="text-muted-foreground text-[10px] font-medium uppercase">Fat</p>
                    <p className="text-foreground text-xl font-bold">
                      {fat} <span className="text-muted-foreground text-xs font-normal">g</span>
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </section>
  );
}
