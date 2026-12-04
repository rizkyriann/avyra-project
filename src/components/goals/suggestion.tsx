"use client";

import { Activity, Check, Sparkles, X } from "lucide-react";
import type { HTMLAttributes } from "react";
import { Button3D } from "react-3d-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GoalsFormValues } from "./types";

interface SuggestionProps {
  suggestedGoals: GoalsFormValues | null;
  isLoadingSuggestion: boolean;
  activityLevel: string;
  onSuggest: () => void;
  onAccept: () => void;
  onDismissSuggestion: () => void;
}

const macroLabels = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fat", label: "Fat" },
] as const;

export function Suggestion({
  suggestedGoals,
  isLoadingSuggestion,
  activityLevel,
  onSuggest,
  onAccept,
  onDismissSuggestion,
}: SuggestionProps) {
  return (
    <Card className="border-muted bg-card text-foreground ring-muted/50 col-span-12 flex h-full flex-col justify-between gap-y-0 rounded-xl border-2 py-0 shadow-lg ring-2 max-lg:col-span-1 max-sm:[--card-spacing:1rem] lg:col-span-6">
      <CardHeader className="border-primary bg-primary text-primary-foreground flex min-h-12 flex-col gap-2 rounded-t-xl border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <Sparkles className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-primary-foreground text-[13px] font-bold tracking-[0.08em] uppercase">
              Smart suggestion
            </CardTitle>
          </div>
        </div>
        <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold tracking-[0.08em] uppercase">
          <Activity className="size-3" aria-hidden="true" />
          {activityLevel}
        </span>
      </CardHeader>

      <CardContent data-tour="goals-suggestion-card" className="bg-card p-3">
        <div className="border-border bg-muted/20 rounded-lg border p-3 shadow-[inset_0_1px_0_var(--secondary)]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-muted-foreground text-[10px] font-bold tracking-[0.08em] uppercase">
              Recommended daily target
            </p>
            <span className="text-muted-foreground text-[10px] font-medium uppercase">Review</span>
          </div>

          <div className="border-border/70 mb-3 flex items-baseline gap-2 border-b pb-2">
            <span className="text-foreground text-2xl font-bold tabular-nums">
              {suggestedGoals ? suggestedGoals.calories.toLocaleString("en-US") : "—"}
            </span>
            <span className="text-muted-foreground text-xs font-medium uppercase">kcal / day</span>
          </div>

          {suggestedGoals ? (
            <div className="divide-border/70 grid grid-cols-3 divide-x">
              {macroLabels.map((macro) => (
                <div key={macro.key} className="px-2 text-center first:pl-0 last:pr-0">
                  <p className="text-muted-foreground text-[10px] font-medium uppercase">
                    {macro.label}
                  </p>
                  <p className="text-foreground mt-0.5 text-sm font-bold tabular-nums">
                    {suggestedGoals[macro.key]}g
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">No recommendation generated yet.</p>
          )}
        </div>
      </CardContent>

      {suggestedGoals ? (
        <div className="border-border/70 flex flex-col gap-2 border-t p-2 sm:flex-row sm:justify-end">
          <Button3D
            type="secondary"
            size="md"
            rounded="lg"
            onPress={onDismissSuggestion}
            className="nutrilog-3d-button w-full sm:w-auto"
          >
            <X className="size-4" aria-hidden="true" />
            Dismiss
          </Button3D>
          <Button3D
            type="success"
            size="md"
            rounded="lg"
            onPress={onAccept}
            containerProps={{ "data-tour": "goals-accept" } as HTMLAttributes<HTMLElement>}
            className="nutrilog-3d-button w-full sm:w-auto"
          >
            <Check className="size-4" aria-hidden="true" />
            Use these values
          </Button3D>
        </div>
      ) : (
        <div className="border-border/70 flex justify-center border-t p-2">
          <Button3D
            type="success"
            size="lg"
            rounded="lg"
            onPress={onSuggest}
            loading={isLoadingSuggestion}
            loadingText="Calculating..."
            containerProps={{ "data-tour": "goals-suggest" } as HTMLAttributes<HTMLElement>}
            className="nutrilog-3d-button w-[240px] max-w-xs"
          >
            SUGGEST TARGETS
          </Button3D>
        </div>
      )}
    </Card>
  );
}
