"use client";

import { useState } from "react";
import type { HTMLAttributes } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { Button3D } from "react-3d-button";
import { toast } from "sonner";
import { ActiveProfile } from "./active-profile";
import { GoalObjective } from "./goal-objective";
import { Suggestion } from "./suggestion";
import { ManualConfiguration } from "./manual-configuration";
import type { GoalsFormValues, GoalsPageProps } from "./types";
import { goalsFormSchema } from "./types";
import {
  distributionToGrams,
  gramsToDistribution,
  normalizeDistribution,
  updateDistribution,
  type MacroDistribution,
  type MacroKey,
} from "./macro-distribution";

function toNumber(value: number | string | undefined) {
  return typeof value === "string" ? Number(value) || 0 : value || 0;
}

export default function GoalsPage({ profileId, profile, currentGoal }: GoalsPageProps) {
  const [suggestedGoals, setSuggestedGoals] = useState<GoalsFormValues | null>(null);
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedGoals, setHasSavedGoals] = useState(Boolean(currentGoal));

  const initialCalories = currentGoal?.calories ?? 0;
  const initialDistribution = gramsToDistribution(initialCalories, {
    protein: currentGoal?.protein ?? 0,
    carbs: currentGoal?.carbs ?? 0,
    fat: currentGoal?.fat ?? 0,
  });
  const initialMacroGrams = distributionToGrams(initialCalories, initialDistribution);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    getValues,
    watch,
  } = useForm({
    resolver: zodResolver(goalsFormSchema),
    defaultValues: {
      calories: initialCalories,
      ...initialMacroGrams,
      objective: currentGoal?.objective || "MAINTAIN",
    },
  });

  const watched = watch();
  const selectedObjective = watch("objective");
  const [distribution, setDistribution] = useState<MacroDistribution>(initialDistribution);

  const proteinNum = toNumber(watched.protein);
  const carbsNum = toNumber(watched.carbs);
  const fatNum = toNumber(watched.fat);

  const proteinCal = proteinNum * 4;
  const carbsCal = carbsNum * 4;
  const fatCal = fatNum * 9;

  const calorieTarget = toNumber(watched.calories);

  function applyDistribution(nextDistribution: MacroDistribution) {
    setDistribution(nextDistribution);
    const nextGrams = distributionToGrams(calorieTarget, nextDistribution);
    setValue("protein", nextGrams.protein, { shouldDirty: true, shouldValidate: true });
    setValue("carbs", nextGrams.carbs, { shouldDirty: true, shouldValidate: true });
    setValue("fat", nextGrams.fat, { shouldDirty: true, shouldValidate: true });
  }

  function handleDistributionChange(key: MacroKey, value: number) {
    applyDistribution(updateDistribution(distribution, key, value));
  }

  const handleSuggestGoals = async () => {
    try {
      setIsLoadingSuggestion(true);
      const objective = getValues("objective");
      const res = await fetch("/api/v1/goals/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, objective }),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        const message =
          error?.error?.details?.[0]?.issue ?? error?.error?.message ?? error?.message;
        throw new Error(typeof message === "string" ? message : "Failed to suggest goals");
      }
      const data = (await res.json()) as GoalsFormValues;
      const calories = toNumber(data.calories);
      const suggestedDistribution = gramsToDistribution(calories, {
        protein: toNumber(data.protein),
        carbs: toNumber(data.carbs),
        fat: toNumber(data.fat),
      });
      const suggestedGrams = distributionToGrams(calories, suggestedDistribution);
      setSuggestedGoals({ ...data, calories, ...suggestedGrams });
      toast.success("Goals suggested! Review and accept below.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to suggest goals");
    } finally {
      setIsLoadingSuggestion(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (!suggestedGoals) return;
    const nextDistribution = normalizeDistribution({
      protein: (suggestedGoals.protein * 4 * 100) / suggestedGoals.calories,
      carbs: (suggestedGoals.carbs * 4 * 100) / suggestedGoals.calories,
      fat: (suggestedGoals.fat * 9 * 100) / suggestedGoals.calories,
    });
    const nextGrams = distributionToGrams(suggestedGoals.calories, nextDistribution);
    setDistribution(nextDistribution);
    setValue("calories", suggestedGoals.calories);
    setValue("protein", nextGrams.protein, { shouldDirty: true, shouldValidate: true });
    setValue("carbs", nextGrams.carbs, { shouldDirty: true, shouldValidate: true });
    setValue("fat", nextGrams.fat, { shouldDirty: true, shouldValidate: true });
    setValue("objective", suggestedGoals.objective);
    setSuggestedGoals(null);
    toast.success("Suggested goals loaded!");
  };

  const onSubmit = async (data: GoalsFormValues) => {
    try {
      setIsSaving(true);
      const res = await fetch("/api/v1/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          calories: data.calories,
          protein: data.protein,
          carbs: data.carbs,
          fat: data.fat,
          objective: data.objective,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const msg = errBody.error?.message || "Failed to save goals";
        throw new Error(msg);
      }
      toast.success("Nutrition goal has been saved");
      setSuggestedGoals(null);
      setHasSavedGoals(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save goals");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setDistribution(initialDistribution);
    setValue("calories", initialCalories);
    setValue("protein", initialMacroGrams.protein);
    setValue("carbs", initialMacroGrams.carbs);
    setValue("fat", initialMacroGrams.fat);
    setValue("objective", currentGoal?.objective || "MAINTAIN");
    setSuggestedGoals(null);
    toast.success("Nutrition goal has been reset");
  };

  const handleDismissSuggestion = () => {
    setSuggestedGoals(null);
    setValue("objective", currentGoal?.objective || "MAINTAIN");
  };

  return (
    <form
      data-tour="goals-form"
      data-tour-goals-saved={hasSavedGoals}
      onSubmit={handleSubmit(onSubmit)}
      className="min-h-screen"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-8 sm:py-4">
        <header className="border-primary/20 bg-primary/5 relative mb-5 overflow-hidden rounded-2xl border px-4 py-2 sm:px-5 sm:py-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0">
                <p className="text-primary mb-0.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                  Nutrition planning · {profile.name}
                </p>
                <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                  Nutrition goals
                </h1>
                <p className="text-muted-foreground mt-0.5 text-sm leading-relaxed">
                  Set daily targets that fit your routine.
                </p>
              </div>
            </div>
            <Button3D
              type="success"
              size="lg"
              rounded="lg"
              loading={isSaving}
              loadingText="Saving..."
              before={<Save className="size-4" aria-hidden="true" />}
              containerProps={{ "data-tour": "goals-save" } as HTMLAttributes<HTMLElement>}
              className="nutrilog-3d-button w-full min-w-[160px] sm:w-auto"
            >
              Save goals
            </Button3D>
          </div>
        </header>

        <ActiveProfile
          profile={profile}
          proteinCal={proteinCal}
          carbsCal={carbsCal}
          fatCal={fatCal}
          calories={
            typeof watched.calories === "string"
              ? parseFloat(watched.calories) || 0
              : watched.calories
          }
          protein={
            typeof watched.protein === "string" ? parseFloat(watched.protein) || 0 : watched.protein
          }
          carbs={typeof watched.carbs === "string" ? parseFloat(watched.carbs) || 0 : watched.carbs}
          fat={typeof watched.fat === "string" ? parseFloat(watched.fat) || 0 : watched.fat}
          hasGoal={hasSavedGoals}
        />

        <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
          <GoalObjective
            selectedObjective={selectedObjective}
            onSelect={(val) => setValue("objective", val)}
          />

          <div id="smart-suggestion" className="col-span-12 max-lg:col-span-1 lg:col-span-6">
            <Suggestion
              suggestedGoals={suggestedGoals}
              isLoadingSuggestion={isLoadingSuggestion}
              activityLevel={profile.activityLevel}
              onSuggest={handleSuggestGoals}
              onAccept={handleAcceptSuggestion}
              onDismissSuggestion={handleDismissSuggestion}
            />
          </div>

          <ManualConfiguration
            register={register}
            errors={errors}
            distribution={distribution}
            macroGrams={{ protein: proteinNum, carbs: carbsNum, fat: fatNum }}
            onDistributionChange={handleDistributionChange}
            totalMacroCal={calorieTarget}
          />
        </div>
      </div>
    </form>
  );
}
