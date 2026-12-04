"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, SmilePlus, Angry, Frown } from "lucide-react";
import { cn } from "@/lib/utils";
import DayViewDialog from "./day-view-dialog";
import { useCalendar, useCalendarCell, useCalendarGrid } from "@react-aria/calendar";
import { useCalendarState } from "@react-stately/calendar";
import { useLocale } from "@react-aria/i18n";
import { createCalendar, today, getLocalTimeZone, CalendarDate } from "@internationalized/date";

interface CalendarPageProps {
  profileId: string;
}

type DayStatus = "gray" | "green" | "yellow" | "red";

interface DayLog {
  date: string;
  status: DayStatus;
  calories?: number;
  calorieGoal?: number;
}

interface DayStats {
  date: string;
  totals: {
    calories: number;
  } | null;
}

export default function CalendarPage({ profileId }: CalendarPageProps) {
  const { locale } = useLocale();
  const state = useCalendarState({
    locale,
    createCalendar,
    visibleDuration: { months: 1 },
  });

  const [dayLogs, setDayLogs] = useState<Record<string, DayLog>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const processMealLogs = (days: DayStats[]) => {
    const logsMap: Record<string, DayLog> = {};

    days.forEach((day) => {
      if (!day.totals) return;

      const date = day.date;
      const calories = day.totals.calories;
      const calorieGoal = 2000;
      const percentage = (calories / calorieGoal) * 100;

      let status: DayStatus = "gray";
      if (calories > 0) {
        if (percentage >= 90 && percentage <= 110) {
          status = "green";
        } else if (
          (percentage >= 75 && percentage < 90) ||
          (percentage > 110 && percentage <= 125)
        ) {
          status = "yellow";
        } else {
          status = "red";
        }
      }

      logsMap[date] = {
        date,
        status,
        calories,
        calorieGoal,
      };
    });

    setDayLogs(logsMap);
  };

  const fetchMonthData = useCallback(async () => {
    try {
      const year = state.visibleRange.start.year;
      const month = state.visibleRange.start.month;
      const startDate = new CalendarDate(year, month, 1);
      const endDate = startDate.add({ months: 1 }).subtract({ days: 1 });

      const response = await fetch(
        `/api/v1/meal-logs?profileId=${profileId}&from=${startDate}&to=${endDate}`,
      );

      if (!response.ok) throw new Error("Failed to fetch meal logs");

      const data = await response.json();
      processMealLogs(data.days);
    } catch (error) {
      console.error("Failed to fetch month data:", error);
    }
  }, [profileId, state.visibleRange.start.year, state.visibleRange.start.month]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMonthData();
  }, [fetchMonthData]);

  const getDayStatus = (date: CalendarDate): DayStatus => {
    const dateStr = date.toString();
    return dayLogs[dateStr]?.status || "gray";
  };

  const getStatusColor = (status: DayStatus) => {
    switch (status) {
      case "green":
        return "bg-green-500";
      case "yellow":
        return "bg-yellow-500";
      case "red":
        return "bg-red-500";
      default:
        return "bg-muted";
    }
  };

  const handleDateClick = (date: CalendarDate) => {
    setSelectedDate(date.toString());
  };

  const { calendarProps, prevButtonProps, nextButtonProps, title } = useCalendar({}, state);

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        {/* Calendar Container */}
        <div
          {...calendarProps}
          className="border-2 border-muted bg-card rounded-xl p-6 shadow-lg ring-2 ring-muted/50 max-sm:p-3"
        >
          {/* Month Navigation */}
          <div className="mb-6 grid grid-cols-3 items-center max-sm:mb-4">
            <div />
            <div className="flex items-center justify-center gap-2 max-sm:gap-1">
              <button
                onClick={() => state.focusPreviousPage()}
                aria-label={prevButtonProps["aria-label"]}
                className="border-primary-foreground/20 bg-primary text-primary-foreground hover:bg-primary/80 rounded-md border-b-[2px] p-1 shadow-sm max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <h2 className="text-center text-xl font-semibold whitespace-nowrap">{title}</h2>
              <button
                onClick={() => state.focusNextPage()}
                aria-label={nextButtonProps["aria-label"]}
                className="border-primary-foreground/20 bg-primary text-primary-foreground hover:bg-primary/80 rounded-md border-b-[2px] p-1 shadow-sm max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => state.setFocusedDate(today(getLocalTimeZone()))}
                className="border-primary-foreground/20 bg-primary text-primary-foreground hover:bg-primary/80 rounded-md border-b-[2px] px-2 py-1 text-xs font-medium shadow-sm max-sm:min-h-11 max-sm:px-3 max-sm:py-2"
              >
                Today
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <CalendarGrid
            state={state}
            dayLogs={dayLogs}
            onDateClick={handleDateClick}
            getStatusColor={getStatusColor}
            getDayStatus={getDayStatus}
          />

          {/* Legend */}
          <div className="mt-4 flex flex-nowrap items-center justify-center gap-4 text-base max-sm:justify-start max-sm:gap-2 max-sm:overflow-x-auto max-sm:text-xs">
            {[
              {
                icon: SmilePlus,
                bg: "bg-green-500",
                iconClass: "text-white",
                label: "On target",
                mobileLabel: "Target",
              },
              {
                icon: Frown,
                bg: "bg-yellow-500",
                iconClass: "text-white",
                label: "Mild variance",
                mobileLabel: "Mild",
              },
              {
                icon: Angry,
                bg: "bg-red-500",
                iconClass: "text-white",
                label: "Significant variance",
                mobileLabel: "Significant",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex shrink-0 items-center gap-1 font-semibold" title={item.label}>
                  <div className={`flex h-7 w-7 items-center justify-center rounded-sm ${item.bg}`}>
                    <Icon className={`h-5 w-5 ${item.iconClass}`} />
                  </div>
                  <span className="text-muted-foreground sm:hidden">{item.mobileLabel}</span>
                  <span className="text-muted-foreground hidden sm:inline">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Totals vs Goal */}

      {/* Day View Dialog */}
      <DayViewDialog
        profileId={profileId}
        selectedDate={selectedDate}
        onOpenChange={(open) => {
          if (!open) setSelectedDate(null);
        }}
        onMealUpdated={() => {
          fetchMonthData();
        }}
      />
    </div>
  );
}

function CalendarGrid({
  state,
  dayLogs,
  onDateClick,
  getStatusColor,
  getDayStatus,
}: {
  state: ReturnType<typeof useCalendarState>;
  dayLogs: Record<string, DayLog>;
  onDateClick: (date: CalendarDate) => void;
  getStatusColor: (status: DayStatus) => string;
  getDayStatus: (date: CalendarDate) => DayStatus;
}) {
  const { gridProps, headerProps, weekDays, weeksInMonth } = useCalendarGrid(
    { weekdayStyle: "short" },
    state,
  );
  const currentMonth = state.visibleRange.start.month;

  return (
    <div {...gridProps}>
      {/* Weekday headers */}
      <div {...headerProps} className="grid grid-cols-7 gap-2 max-sm:gap-1">
        {weekDays.map((day, i) => (
          <div key={i} className="text-muted-foreground py-2 text-center text-sm font-semibold max-sm:text-[10px]">
            {day}
          </div>
        ))}
      </div>

      {/* Weeks */}
      <div className="grid grid-cols-7 gap-2 max-sm:gap-1">
        {Array.from({ length: weeksInMonth }, (_, wi) => {
          const week = state.getDatesInWeek(wi);
          return week.map((date, di) => {
            if (!date) {
              return (
                <div key={`empty-${wi}-${di}`} className="bg-muted/20 aspect-square rounded-lg" />
              );
            }

            return (
              <CalendarCell
                key={date.toString()}
                state={state}
                date={date}
                dayLogs={dayLogs}
                onDateClick={onDateClick}
                getStatusColor={getStatusColor}
                getDayStatus={getDayStatus}
                currentMonth={currentMonth}
              />
            );
          });
        })}
      </div>
    </div>
  );
}

function CalendarCell({
  state,
  date,
  dayLogs,
  onDateClick,
  getStatusColor,
  getDayStatus,
  currentMonth,
}: {
  state: ReturnType<typeof useCalendarState>;
  date: CalendarDate;
  dayLogs: Record<string, DayLog>;
  onDateClick: (date: CalendarDate) => void;
  getStatusColor: (status: DayStatus) => string;
  getDayStatus: (date: CalendarDate) => DayStatus;
  currentMonth: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { cellProps, buttonProps, formattedDate } = useCalendarCell({ date }, state, ref);

  const isOutsideMonth = date.month !== currentMonth;
  const status = getDayStatus(date);
  const log = dayLogs[date.toString()];

  return (
    <div {...cellProps}>
      <div
        ref={ref}
        {...buttonProps}
        onClick={() => onDateClick(date)}
        className={cn(
          "group aspect-square rounded-lg border p-2 text-right transition-all max-sm:rounded-md max-sm:p-1",
          isOutsideMonth
            ? "bg-muted/30 border-transparent opacity-40"
            : "border-border hover:border-primary cursor-pointer hover:shadow-md",
          !isOutsideMonth && getStatusColor(status),
        )}
        title={log ? `${log.calories?.toFixed(0)} / ${log.calorieGoal} cal` : "No logs"}
      >
        <div
          className={cn(
            "text-sm font-semibold max-sm:text-xs",
            isOutsideMonth ? "text-muted-foreground" : "text-foreground/90",
          )}
        >
          {formattedDate}
        </div>
        {!isOutsideMonth && log && (
          <div className="text-foreground/70 mt-1 text-xs max-sm:mt-0.5 max-sm:text-[9px]">
            {log.calories?.toFixed(0)} cal
          </div>
        )}
      </div>
    </div>
  );
}
