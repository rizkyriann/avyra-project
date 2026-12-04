"use client";

import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DailyMealLog } from "./daily-meal-log";
import type { Meal } from "./daily-meal-log";

interface DailyLogCardProps {
  selectedDate: number;
  currentDate: Date;
  meals: Meal[];
  loading: boolean;
  onDeleteItem?: (itemId: string) => void;
}

export function DailyLogCard({
  selectedDate,
  currentDate,
  meals,
  loading,
  onDeleteItem,
}: DailyLogCardProps) {
  const formattedDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    selectedDate,
  ).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <Card className="border-2 border-muted bg-card text-foreground flex h-150 flex-col rounded-xl py-0 shadow-lg ring-2 ring-muted/50">
      <CardHeader className="border-primary bg-primary text-primary-foreground flex flex-col gap-2 rounded-t-xl border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <CalendarDays className="size-3.5" aria-hidden="true" />
          </span>
          <CardTitle className="text-primary-foreground text-sm font-bold tracking-[0.08em] uppercase">
            Daily log summary
          </CardTitle>
        </div>
        <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit rounded-full border px-2 py-1 text-[11px] font-bold tracking-[0.08em] uppercase">
          {formattedDate}
        </span>
      </CardHeader>

      <CardContent className="bg-card min-h-0 flex-1 p-3">
        <DailyMealLog meals={meals} loading={loading} onDeleteItem={onDeleteItem} />
      </CardContent>
    </Card>
  );
}
