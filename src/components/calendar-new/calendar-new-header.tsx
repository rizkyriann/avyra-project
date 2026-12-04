"use client";

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface CalendarNewHeaderProps {
  currentDate: Date;
  viewMode: "monthly" | "weekly";
  onViewModeChange: (mode: "monthly" | "weekly") => void;
}

export function CalendarNewHeader({
  currentDate,
  viewMode,
  onViewModeChange,
}: CalendarNewHeaderProps) {
  return (
    <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
      <div>
        <h2 className="text-foreground text-3xl font-bold sm:text-4xl">Food Diary</h2>
        <div className="text-muted-foreground mt-1 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          <span className="text-base font-medium">
            {currentDate.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </div>
    </header>
  );
}
