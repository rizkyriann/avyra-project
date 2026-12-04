"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MacroWidgetProps {
  label: string;
  current: number;
  goal: number;
  unit: string;
  icon: React.ReactNode;
  bgColor: string;
  barColor: string;
}

export function MacroWidget({
  label,
  current,
  goal,
  unit,
  icon,
  bgColor,
  barColor,
}: MacroWidgetProps) {
  const percentage = useMemo(() => {
    if (goal === 0) return 0;
    return Math.min(100, (current / goal) * 100);
  }, [current, goal]);

  return (
    <Card className="shadow-lg ring-2 ring-muted/50 border-2 border-muted max-sm:[--card-spacing:1rem]">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-1">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-lg ${bgColor}`}
            aria-hidden="true"
          >
            {icon}
          </div>
          <div className="flex-1">
            <CardTitle className="text-muted-foreground text-sm font-medium">{label}</CardTitle>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl font-bold">{Math.round(current)}</span>
              <span className="text-muted-foreground text-xs">
                / {Math.round(goal)} {unit}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="bg-muted h-2 w-full overflow-hidden rounded-full"
          role="progressbar"
          aria-valuenow={Math.round(percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label} ${Math.round(percentage)}% of target`}
        >
          <div
            className={`h-full transition-all ${barColor}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <p className="text-muted-foreground mt-1 text-right text-xs">{Math.round(percentage)}%</p>
      </CardContent>
    </Card>
  );
}
