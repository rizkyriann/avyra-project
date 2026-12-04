"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useMealLogging } from "@/components/meal-logging/meal-logging-provider";
import { CalendarGrid } from "./calendar-grid";
import { CalorieProgress } from "./calorie-progress";
import { DailyLogCard } from "./daily-log-card";
import { getGoalForDate, type NutritionGoalVersion } from "./goals";
import { getAppDateOnly } from "@/lib/utils/date";

interface CalendarNewPageProps {
  profileId: string;
  profileName: string;
  goals: NutritionGoalVersion[];
}

interface DayData {
  date: string;
  mealCount: number;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  } | null;
}

interface MealItem {
  id: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  food?: { name: string };
  recipe?: { name: string };
}

interface Meal {
  id: string;
  mealType: string;
  items: MealItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  } | null;
}

interface DailyData {
  date: string;
  meals: Meal[];
}

export default function CalendarNewPage({ profileId, profileName, goals }: CalendarNewPageProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().getDate());
  const [monthDayData, setMonthDayData] = useState<Record<string, DayData>>({});
  const [dailyData, setDailyData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [localRefreshKey, setLocalRefreshKey] = useState(0);

  const { refreshTrigger } = useMealLogging();

  const selectedDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`;
  const targets = getGoalForDate(goals, selectedDateStr);

  const calorieGoal = targets.calories;
  const proteinGoal = targets.protein;
  const carbsGoal = targets.carbs;
  const fatGoal = targets.fat;

  // Fetch month data for calendar
  useEffect(() => {
    const fetchMonthData = async () => {
      try {
        setLoading(true);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0);

        const from = getAppDateOnly(startDate);
        const to = getAppDateOnly(endDate);

        const response = await fetch(
          `/api/v1/meal-logs?profileId=${profileId}&from=${from}&to=${to}`,
        );

        if (response.ok) {
          const data = await response.json();
          const dayDataMap: Record<string, DayData> = {};

          if (data?.days) {
            data.days.forEach((day: DayData) => {
              dayDataMap[day.date] = day;
            });
          }

          setMonthDayData(dayDataMap);
        }
      } catch (error) {
        console.error("Failed to fetch month data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMonthData();
  }, [currentDate, profileId, refreshTrigger, localRefreshKey]);

  // Fetch daily data when selected date changes
  useEffect(() => {
    const fetchDailyData = async () => {
      try {
        setDailyLoading(true);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}`;

        const response = await fetch(`/api/v1/meal-logs?profileId=${profileId}&date=${dateStr}`);

        if (response.ok) {
          const data = await response.json();
          setDailyData(data);
        }
      } catch (error) {
        console.error("Failed to fetch daily data:", error);
      } finally {
        setDailyLoading(false);
      }
    };

    fetchDailyData();
  }, [selectedDate, currentDate, profileId, refreshTrigger, localRefreshKey]);

  // Calculate totals from daily data
  const meals = dailyData?.meals || [];
  const breakfastMeal = meals.find((m) => m.mealType === "BREAKFAST");
  const lunchMeal = meals.find((m) => m.mealType === "LUNCH");
  const dinnerMeal = meals.find((m) => m.mealType === "DINNER");
  const snackMeal = meals.find((m) => m.mealType === "SNACK");

  const breakfastTotal = breakfastMeal?.totals?.calories || 0;
  const lunchTotal = lunchMeal?.totals?.calories || 0;
  const dinnerTotal = dinnerMeal?.totals?.calories || 0;
  const snackTotal = snackMeal?.totals?.calories || 0;
  const totalCalories = breakfastTotal + lunchTotal + dinnerTotal + snackTotal;

  const handleDeleteItem = async (itemId: string) => {
    try {
      const res = await fetch(`/api/v1/meal-logs/item/${itemId}`, { method: "DELETE" });
      if (res.ok) {
        // Optimistic update: remove item from daily data
        if (dailyData) {
          const updatedMeals = dailyData.meals
            .map((meal) => ({
              ...meal,
              items: meal.items.filter((item) => item.id !== itemId),
            }))
            .filter((meal) => meal.items.length > 0);
          setDailyData({ ...dailyData, meals: updatedMeals });
        }
        setLocalRefreshKey((k) => k + 1);
        toast.success("Item deleted");
      } else {
        toast.error("Failed to delete item");
      }
    } catch (error) {
      console.error("Failed to delete item:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete item");
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  return (
    <div className="min-h-screen">
      <main className="min-h-screen p-4 px-4 py-3 pb-24 sm:p-8 sm:px-8 sm:py-4 md:pb-8">
        <header className="border-primary/20 bg-primary/5 relative mb-5 overflow-hidden rounded-2xl border px-4 py-2 sm:px-5 sm:py-2">
          <div className="flex items-start gap-3">
            <div className="min-w-0">
              <p className="text-primary mb-0.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                Nutrition tracking · {profileName}
              </p>
              <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                Food diary
              </h1>
              <p className="text-muted-foreground mt-0.5 text-sm leading-relaxed">
                Track your meals and review your daily nutrition progress.
              </p>
            </div>
          </div>
        </header>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 items-start gap-2 xl:grid-cols-12">
          {/* Calendar Section */}
          <CalendarGrid
            profileId={profileId}
            currentDate={currentDate}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            loading={loading}
            monthDayData={monthDayData}
            goals={goals}
          />

          {/* Daily Log Section */}
          <section className="flex flex-col gap-6 xl:col-span-6">
            <DailyLogCard
              selectedDate={selectedDate}
              currentDate={currentDate}
              meals={meals}
              loading={dailyLoading}
              onDeleteItem={handleDeleteItem}
            />
          </section>

          {/* Calorie Progress - Below Calendar */}
          <div className="border-2 border-muted bg-card rounded-xl px-5 py-2.5 shadow-lg ring-2 ring-muted/50 sm:px-6 sm:py-3 xl:col-span-12">
            <CalorieProgress
              totalCalories={totalCalories}
              calorieGoal={calorieGoal}
              proteinGoal={proteinGoal}
              carbsGoal={carbsGoal}
              fatGoal={fatGoal}
              breakfastProtein={breakfastMeal?.totals?.protein || 0}
              lunchProtein={lunchMeal?.totals?.protein || 0}
              dinnerProtein={dinnerMeal?.totals?.protein || 0}
              snackProtein={snackMeal?.totals?.protein || 0}
              breakfastCarbs={breakfastMeal?.totals?.carbs || 0}
              lunchCarbs={lunchMeal?.totals?.carbs || 0}
              dinnerCarbs={dinnerMeal?.totals?.carbs || 0}
              snackCarbs={snackMeal?.totals?.carbs || 0}
              breakfastFat={breakfastMeal?.totals?.fat || 0}
              lunchFat={lunchMeal?.totals?.fat || 0}
              dinnerFat={dinnerMeal?.totals?.fat || 0}
              snackFat={snackMeal?.totals?.fat || 0}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
