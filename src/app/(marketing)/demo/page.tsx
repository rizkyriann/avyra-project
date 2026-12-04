"use client";

import { Flame, Beef, Wheat, Droplets, Salad } from "lucide-react";
import { MacroWidget } from "@/components/dashboard/macro-widget";
import { WeeklySummaryDemo } from "@/components/dashboard/weekly-summary-demo";
import { DailyMealLog } from "@/components/dashboard/daily-meal-log";
import { CalorieTrendChartDemo } from "@/components/dashboard/calorie-trend-chart";
import { GoalProgress } from "@/components/dashboard/goal-progress";
import { dummyDashboardData } from "@/lib/dummy-dashboard-data";

export default function DemoDashboard() {
  const stats = dummyDashboardData;

  return (
    <main className="bg-muted/20 flex-1">
      <div className="mx-auto w-full max-w-7xl space-y-5 px-2 py-6 sm:px-4 lg:px-10 lg:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-primary text-xs font-bold tracking-[0.18em] uppercase">
              Product preview
            </p>
            <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Avyra Dashboard
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed sm:text-base">
              Explore a sample week of nutrition data before creating your account.
            </p>
          </div>
          <span className="border-primary/20 bg-primary/5 text-primary inline-flex w-fit items-center rounded-full border px-3 py-2 text-xs font-bold">
            Sample data
          </span>
        </header>

        {/* Macros Row */}
        <section
          aria-label="Daily macro summary"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        >
          <MacroWidget
            label="Calories"
            current={stats.today.totals.calories}
            goal={2000}
            unit="kcal"
            icon={<Flame className="h-6 w-4 text-orange-500" />}
            bgColor="bg-orange-100"
            barColor="bg-orange-400"
          />
          <MacroWidget
            label="Protein"
            current={stats.today.totals.protein}
            goal={150}
            unit="g"
            icon={<Beef className="h-4 w-4 text-green-600" />}
            bgColor="bg-green-100"
            barColor="bg-primary"
          />
          <MacroWidget
            label="Carbs"
            current={stats.today.totals.carbs}
            goal={200}
            unit="g"
            icon={<Wheat className="h-4 w-4 text-yellow-500" />}
            bgColor="bg-yellow-100"
            barColor="bg-yellow-400"
          />
          <MacroWidget
            label="Fat"
            current={stats.today.totals.fat}
            goal={65}
            unit="g"
            icon={<Droplets className="h-4 w-4 text-lime-500" />}
            bgColor="bg-lime-100"
            barColor="bg-lime-500"
          />
          <MacroWidget
            label="Fiber"
            current={stats.today.totals.fiber}
            goal={30}
            unit="g"
            icon={<Salad className="h-4 w-4 text-emerald-500" />}
            bgColor="bg-emerald-100"
            barColor="bg-emerald-500"
          />
        </section>

        {/* Main Content Grid */}
        <section
          aria-label="Weekly summary and daily meal log"
          className="grid grid-cols-1 gap-3 lg:grid-cols-3"
        >
          <WeeklySummaryDemo average={stats.last7Days.average} />
          <DailyMealLog profileId="" today={stats.today} refreshTrigger={0} />
        </section>

        {/* Bottom Row */}
        <section
          aria-label="Calorie trend and goal progress"
          className="grid grid-cols-1 gap-3 lg:grid-cols-2"
        >
          <CalorieTrendChartDemo days={stats.last7Days.days} goal={2000} />
          <GoalProgress
            streak={stats.goalProgress.currentStreak}
            goal={stats.goalProgress.targetDays}
          />
        </section>
      </div>
    </main>
  );
}
