"use client";

import { ReactNode, useState, useCallback, useContext, createContext } from "react";
import QuickAddMealDialog from "./quick-add-meal-dialog";
import CommandPalette from "./command-palette";

export type QuickAddMode = "choice" | "search" | "custom";

interface MealLoggingContextType {
  handleOpenQuickAdd: (
    date?: string,
    mealType?: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK",
    mode?: QuickAddMode,
  ) => void;
  refreshTrigger: number;
}

const MealLoggingContext = createContext<MealLoggingContextType | null>(null);

export function useMealLogging() {
  const context = useContext(MealLoggingContext);
  if (!context) {
    throw new Error("useMealLogging must be used within a MealLoggingProvider");
  }
  return context;
}

interface MealLoggingProviderProps {
  children: ReactNode;
  profileId: string;
}

export default function MealLoggingProvider({ children, profileId }: MealLoggingProviderProps) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>();
  const [selectedMealType, setSelectedMealType] = useState<
    "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK"
  >();
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>("search");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleOpenQuickAdd = useCallback(
    (
      date?: string,
      mealType?: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK",
      mode: QuickAddMode = "search",
    ) => {
      setSelectedDate(date);
      setSelectedMealType(mealType);
      setQuickAddMode(mode);
      setQuickAddOpen(true);
    },
    [],
  );

  const handleFoodSelected = useCallback(() => {
    handleOpenQuickAdd();
  }, [handleOpenQuickAdd]);

  const handleMealAdded = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return (
    <MealLoggingContext.Provider value={{ handleOpenQuickAdd, refreshTrigger }}>
      {children}
      <QuickAddMealDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        profileId={profileId}
        selectedDate={selectedDate}
        selectedMealType={selectedMealType}
        view={quickAddMode}
        onViewChange={setQuickAddMode}
        onMealAdded={handleMealAdded}
      />
      <CommandPalette profileId={profileId} onFoodSelected={handleFoodSelected} />
    </MealLoggingContext.Provider>
  );
}
