"use client";

import { Info, Scale, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GoalsFormValues } from "./types";

interface GoalObjectiveProps {
  selectedObjective: GoalsFormValues["objective"];
  onSelect: (value: GoalsFormValues["objective"]) => void;
}

export function GoalObjective({ selectedObjective, onSelect }: GoalObjectiveProps) {
  const objectives: {
    value: GoalsFormValues["objective"];
    label: string;
    desc: string;
    guidance: string;
    icon: React.ReactNode;
    iconColor: string;
    textColor: string;
  }[] = [
    {
      value: "LOSE",
      label: "Lose weight",
      desc: "Sustainable deficit for health",
      guidance:
        "Prioritize a gradual calorie deficit and consistent habits for sustainable progress.",
      icon: <TrendingDown />,
      iconColor: "text-primary",
      textColor: "text-primary",
    },
    {
      value: "MAINTAIN",
      label: "Maintain weight",
      desc: "Perfect balance for longevity",
      guidance:
        "Keep your daily intake close to your needs and focus on steady, balanced routines.",
      icon: <Scale />,
      iconColor: "text-primary",
      textColor: "text-foreground",
    },
    {
      value: "GAIN",
      label: "Gain weight",
      desc: "Muscle focus & surplus",
      guidance:
        "Aim for a controlled calorie surplus with enough protein to support your training goals.",
      icon: <TrendingUp />,
      iconColor: "text-primary",
      textColor: "text-foreground",
    },
  ];

  const selectedObjectiveConfig =
    objectives.find((objective) => objective.value === selectedObjective) ?? objectives[1];

  return (
    <Card
      data-tour="goals-objective"
      className="border-muted bg-card text-foreground ring-muted/50 col-span-12 h-full rounded-xl border-2 py-0 shadow-lg ring-2 max-lg:col-span-1 max-sm:[--card-spacing:1rem] lg:col-span-6"
    >
      <CardHeader className="border-primary bg-primary text-primary-foreground flex min-h-12 flex-col gap-2 rounded-t-xl border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <Target className="size-3.5" aria-hidden="true" />
          </span>
          <CardTitle className="text-primary-foreground text-[13px] font-bold tracking-[0.08em] uppercase">
            Goal objective
          </CardTitle>
        </div>
        <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit items-center rounded-full border px-2 py-1 text-[10px] font-bold tracking-[0.08em] uppercase">
          Choose one
        </span>
      </CardHeader>

      <CardContent className="bg-card flex flex-1 flex-col p-3">
        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
          {objectives.map((obj) => {
            const isChecked = selectedObjective === obj.value;
            return (
              <label
                key={obj.value}
                className={`focus-within:ring-ring/40 relative flex h-full min-h-[124px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center transition-colors focus-within:ring-2 ${
                  isChecked
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background hover:bg-muted/30"
                }`}
              >
                <div
                  className={`border-border bg-muted flex size-8 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-4 ${obj.iconColor}`}
                >
                  {obj.icon}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-sm leading-tight font-semibold ${
                      isChecked ? obj.textColor : "text-foreground"
                    }`}
                  >
                    {obj.label}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs leading-tight">{obj.desc}</p>
                </div>
                <input
                  type="radio"
                  value={obj.value}
                  checked={isChecked}
                  onChange={() => onSelect(obj.value)}
                  className="sr-only"
                />
              </label>
            );
          })}
        </div>
        <div
          aria-live="polite"
          className="border-border/70 mt-2 flex items-start gap-2 border-t pt-2"
        >
          <Info className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs leading-relaxed">
              <span className="text-primary font-bold">{selectedObjectiveConfig.label}:</span>{" "}
              {selectedObjectiveConfig.guidance}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
