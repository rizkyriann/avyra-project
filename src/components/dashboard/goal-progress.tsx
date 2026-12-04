"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Flame } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface GoalProgressProps {
  streak: number;
  goal: number;
}

const RING_SIZE = 140;
const RING_STROKE = 12;

export function GoalProgress({ streak, goal }: GoalProgressProps) {
  const gradientId = useId().replace(/:/g, "");
  const percentage = useMemo(() => {
    if (goal <= 0) return 0;
    return Math.min(100, (streak / goal) * 100);
  }, [streak, goal]);

  const hasStreak = streak > 0;
  const goalReached = goal > 0 && streak >= goal;

  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;

  // Animate the ring fill from 0 to the target percentage whenever data updates.
  const [ringProgress, setRingProgress] = useState(0);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setRingProgress(percentage));
    return () => cancelAnimationFrame(raf);
  }, [percentage]);

  const dashOffset = circumference * (1 - ringProgress / 100);

  // Segmented bar — one segment per goal day (capped to keep it compact).
  const visibleSegments = Math.min(Math.max(goal, 0), 12);
  const filledSegments = Math.min(streak, visibleSegments);
  const daysToGoal = Math.max(goal - streak, 0);

  const status = goalReached
    ? {
        title: "Goal reached!",
        message: "Outstanding consistency — keep the momentum going!",
      }
    : hasStreak
      ? {
          title: "Keep going!",
          message: "You're building a healthy habit — don't stop now!",
        }
      : {
          title: "Start your streak",
          message: "Log a meal today to ignite your consistency streak",
        };

  return (
    <Card className="relative flex h-90 flex-col overflow-hidden border-2 border-muted shadow-lg ring-2 ring-muted/50">
      <CardHeader className="pb-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                goalReached ? "bg-emerald-100" : "bg-orange-100"
              }`}
              aria-hidden="true"
            >
              <Flame
                className={`h-5 w-5 transition-colors ${
                  goalReached ? "text-emerald-600" : "text-orange-500"
                }`}
              />
            </div>
            <CardTitle className="text-base">Goal Streak</CardTitle>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase ${
              goalReached
                ? "bg-emerald-100 text-emerald-700"
                : hasStreak
                  ? "bg-orange-100 text-orange-600"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {goalReached ? "Achieved" : `${Math.round(percentage)}%`}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 pt-1">
        {/* Progress ring with streak count */}
        <div className="shrink-0" aria-hidden="true">
          <div className="relative">
            <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
              <defs>
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop
                    offset="0%"
                    stopColor={goalReached ? "#34d399" : "#fb923c"}
                  />
                  <stop
                    offset="100%"
                    stopColor={goalReached ? "#059669" : "#f59e0b"}
                  />
                </linearGradient>
              </defs>
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={radius}
                fill="none"
                strokeWidth={RING_STROKE}
                className="stroke-muted"
              />
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={radius}
                fill="none"
                stroke={`url(#${gradientId})`}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="relative mb-1">
                <span
                  className={`absolute inset-0 -z-10 animate-pulse rounded-full blur-md ${
                    goalReached ? "bg-emerald-400/40" : "bg-orange-400/40"
                  }`}
                  style={{ animationDuration: "2.2s" }}
                  aria-hidden="true"
                />
                <Flame
                  className={`h-6 w-6 ${goalReached ? "text-emerald-500" : "text-orange-500"}`}
                  fill="currentColor"
                />
              </div>
              <div className="text-4xl font-bold tabular-nums tracking-tight">
                {streak}
              </div>
              <div className="text-muted-foreground text-[10px] font-semibold tracking-widest uppercase">
                days
              </div>
            </div>
          </div>
        </div>

        {/* Status text */}
        <div className="text-center" role="status">
          <h3 className="text-sm font-semibold">{status.title}</h3>
          <p className="text-muted-foreground mt-0.5 text-xs">{status.message}</p>
        </div>

        {/* Segmented progress */}
        <div className="w-full">
          <div
            className="flex gap-1"
            role="progressbar"
            aria-valuenow={Math.round(percentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Goal progress ${Math.round(percentage)}% complete`}
          >
            {Array.from({ length: visibleSegments }, (_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                  i < filledSegments
                    ? goalReached
                      ? "bg-emerald-500"
                      : "bg-gradient-to-r from-orange-400 to-amber-400"
                    : "bg-muted"
                }`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground font-semibold tabular-nums">
              {goal > 0 ? `${streak} / ${goal} days` : `${streak} days logged`}
            </span>
            <span
              className={`font-semibold ${
                goalReached ? "text-emerald-600" : hasStreak ? "text-orange-500" : "text-muted-foreground"
              }`}
            >
              {goalReached
                ? "Goal achieved"
                : hasStreak
                  ? goal > 0
                    ? `${daysToGoal} ${daysToGoal === 1 ? "day" : "days"} to goal`
                    : "Keep logging"
                  : "Start today"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
