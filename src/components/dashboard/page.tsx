"use client";

import { useEffect, useState } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { AlertTriangle, Flame, Beef, Wheat, Droplets, Salad } from "lucide-react";
import { MacroWidget } from "./macro-widget";
import { WeeklySummary, type SummaryPeriod } from "./weekly-summary";
import { DailyMealLog } from "./daily-meal-log";
import { GoalProgress } from "./goal-progress";
import { DashboardSetupCard } from "./setup-card";
import type { DashboardStatistics } from "@/lib/services/statistics";
import { CalorieTrendChartDemo } from "./calorie-trend-chart";
import { useMealLogging } from "@/components/meal-logging/meal-logging-provider";

interface DashboardGoal {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  objective: "LOSE" | "MAINTAIN" | "GAIN";
}

const DEFAULT_GOALS = { calories: 2000, protein: 150, carbs: 200, fat: 65, fiber: 30 };

interface ProfileData {
  name: string;
  gender: string;
  birthDate: Date | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string;
}

export default function DashboardPage({
  profileId,
  goal,
  profileComplete,
  hasGoal,
  profile,
}: {
  profileId: string;
  goal: DashboardGoal | null;
  profileComplete: boolean;
  hasGoal: boolean;
  profile: ProfileData;
}) {
  const { handleOpenQuickAdd, refreshTrigger } = useMealLogging();
  const [stats, setStats] = useState<DashboardStatistics | null>(null);
  const [summaryPeriod, setSummaryPeriod] = useState<SummaryPeriod>("week");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const targets = goal ? { ...goal, fiber: DEFAULT_GOALS.fiber } : DEFAULT_GOALS;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`/api/v1/statistics/dashboard?profileId=${profileId}`);

        if (!response.ok) {
          throw new Error("Failed to fetch dashboard statistics");
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [profileId, refreshTrigger]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        <div className="border-muted bg-card ring-muted/50 w-full max-w-sm rounded-2xl border-2 px-8 py-10 text-center shadow-lg ring-2">
          {/* Lottie in a soft pulsing circle */}
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
            <div
              className="bg-primary/5 absolute inset-0 animate-ping rounded-full"
              style={{ animationDuration: "1.8s" }}
            />
            <div className="bg-muted/60 relative flex h-36 w-36 items-center justify-center rounded-full">
              <DotLottieReact src="/eating-dog.lottie" autoplay loop className="h-28 w-28" />
            </div>
          </div>

          <p className="text-foreground mt-6 text-base font-semibold">
            Preparing your dashboard...
          </p>
          <p className="text-muted-foreground mt-1 text-xs">Fetching today&apos;s nutrition data</p>

          {/* Indeterminate progress bar */}
          <div
            className="bg-muted relative mt-5 h-1.5 w-full overflow-hidden rounded-full"
            role="progressbar"
            aria-label="Loading dashboard"
          >
            <div className="bg-primary absolute inset-y-0 w-1/3 animate-[indeterminate-bar_1.4s_ease-in-out_infinite] rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        <div className="border-muted bg-card ring-muted/50 w-full max-w-sm rounded-2xl border-2 px-8 py-10 text-center shadow-lg ring-2">
          {/* Error icon in a soft red circle */}
          <div className="bg-destructive/10 mx-auto flex h-20 w-20 items-center justify-center rounded-full">
            <AlertTriangle className="text-destructive h-9 w-9" />
          </div>

          <p className="text-foreground mt-5 text-base font-semibold">Error loading dashboard</p>
          <p className="text-muted-foreground mx-auto mt-1 max-w-[260px] text-xs leading-relaxed">
            {error || "Unable to load dashboard data. Please try again."}
          </p>
        </div>
      </div>
    );
  }

  const summaryAverage = summaryPeriod === "today" ? stats.today.totals : stats.last7Days.average;
  const setupComplete = profileComplete && hasGoal;

  // Render setup card if profile or goal is not complete
  if (!setupComplete) {
    return (
      <div className="p-6 max-sm:p-4">
        <div className="mx-auto w-full max-w-7xl">
          <DashboardSetupCard
            profileId={profileId}
            profile={profile}
            existingObjective={goal?.objective ?? null}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-6 max-sm:p-4">
      {/* Macros Row */}
      <div
        data-tour="dashboard-macros"
        className="grid grid-cols-5 gap-3 max-lg:grid-cols-2 max-sm:gap-2"
      >
        {setupComplete ? (
          <>
            <MacroWidget
              label="Calories"
              current={stats.today.totals.calories}
              goal={targets.calories}
              unit="kcal"
              icon={<Flame className="h-6 w-4 text-orange-500" />}
              bgColor="bg-orange-100"
              barColor="bg-orange-400"
            />
            <MacroWidget
              label="Protein"
              current={stats.today.totals.protein}
              goal={targets.protein}
              unit="g"
              icon={<Beef className="h-4 w-4 text-green-600" />}
              bgColor="bg-green-100"
              barColor="bg-primary"
            />
            <MacroWidget
              label="Carbs"
              current={stats.today.totals.carbs}
              goal={targets.carbs}
              unit="g"
              icon={<Wheat className="h-4 w-4 text-yellow-500" />}
              bgColor="bg-yellow-100"
              barColor="bg-yellow-400"
            />
            <MacroWidget
              label="Fat"
              current={stats.today.totals.fat}
              goal={targets.fat}
              unit="g"
              icon={<Droplets className="h-4 w-4 text-lime-500" />}
              bgColor="bg-lime-100"
              barColor="bg-lime-500"
            />
            <MacroWidget
              label="Fiber"
              current={stats.today.totals.fiber}
              goal={targets.fiber}
              unit="g"
              icon={<Salad className="h-4 w-4 text-emerald-500" />}
              bgColor="bg-emerald-100"
              barColor="bg-emerald-500"
            />
          </>
        ) : (
          <div className="border-muted bg-card ring-muted/50 col-span-5 rounded-xl border-2 p-5 text-center shadow-lg ring-2 max-lg:col-span-2">
            <p className="text-sm font-semibold">Your nutrition overview will appear here</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Complete your profile and set a nutrition goal to see your targets and progress.
            </p>
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-1">
        {/* Summary */}
        <WeeklySummary
          average={summaryAverage}
          goal={targets}
          period={summaryPeriod}
          onPeriodChange={setSummaryPeriod}
          profileComplete={profileComplete}
          hasGoal={hasGoal}
        />

        {/* Today's Log */}
        <DailyMealLog
          profileId={profileId}
          today={stats.today}
          onAddMeal={() => handleOpenQuickAdd(undefined, undefined, "choice")}
          refreshTrigger={refreshTrigger}
        />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Calorie Trend */}
        {setupComplete ? (
          <CalorieTrendChartDemo days={stats.last7Days.days} goal={targets.calories} />
        ) : (
          <div className="border-muted bg-card text-muted-foreground ring-muted/50 flex min-h-90 flex-col items-center justify-center rounded-xl border-2 p-6 text-center shadow-lg ring-2">
            <p className="text-foreground text-sm font-semibold">
              Set up your nutrition plan first
            </p>
            <p className="mt-1 text-xs">
              Your calorie trend will appear after your profile and goal are ready.
            </p>
          </div>
        )}

        {/* Goal Progress */}
        <div data-tour="dashboard-streak">
          {setupComplete ? (
            <GoalProgress
              streak={stats.goalProgress.currentStreak}
              goal={stats.goalProgress.targetDays}
            />
          ) : (
            <div className="border-muted bg-card text-muted-foreground ring-muted/50 flex h-full min-h-56 items-center justify-center rounded-xl border-2 p-6 text-center shadow-lg ring-2">
              <div>
                <p className="text-foreground text-sm font-semibold">
                  Your goal streak starts here
                </p>
                <p className="mt-1 text-xs">Create a nutrition goal to track your consistency.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
