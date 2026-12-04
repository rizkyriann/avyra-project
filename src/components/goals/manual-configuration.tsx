"use client";

import { Beef, Calculator, Droplets, Flame, Wheat } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AMDR_LIMITS,
  type MacroDistribution,
  type MacroKey,
  type MacroGrams,
} from "./macro-distribution";

interface ManualConfigurationProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: (...args: any[]) => any;
  errors: Record<string, { message?: string }>;
  distribution: MacroDistribution;
  macroGrams: MacroGrams;
  onDistributionChange: (key: MacroKey, value: number) => void;
  totalMacroCal: number;
}

const macroFields = [
  {
    name: "protein",
    label: "Protein",
    hint: "AMDR 10-35% · 4 kcal/g",
    icon: Beef,
    min: AMDR_LIMITS.protein.min,
    max: AMDR_LIMITS.protein.max,
  },
  {
    name: "carbs",
    label: "Carbohydrates",
    hint: "AMDR 45-65% · 4 kcal/g",
    icon: Wheat,
    min: AMDR_LIMITS.carbs.min,
    max: AMDR_LIMITS.carbs.max,
  },
  {
    name: "fat",
    label: "Fat",
    hint: "AMDR 20-35% · 9 kcal/g",
    icon: Droplets,
    min: AMDR_LIMITS.fat.min,
    max: AMDR_LIMITS.fat.max,
  },
] as const;

export function ManualConfiguration({
  register,
  errors,
  distribution,
  macroGrams,
  onDistributionChange,
  totalMacroCal,
}: ManualConfigurationProps) {
  const hasMacroValues = totalMacroCal > 1;

  return (
    <Card
      data-tour="goals-macro-config"
      className="border-muted bg-card text-foreground ring-muted/50 col-span-12 rounded-xl border-2 p-0 shadow-lg ring-2 max-lg:col-span-1 max-sm:[--card-spacing:1rem]"
    >
      <CardHeader className="border-primary bg-primary text-primary-foreground flex flex-col gap-2 border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <Calculator className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-primary-foreground text-[13px] font-bold tracking-[0.08em] uppercase">
              Manual configuration
            </CardTitle>
            <CardDescription className="text-primary-foreground/80 text-[10px] leading-tight">
              Set targets manually and review the calculated split.
            </CardDescription>
          </div>
        </div>
        <span className="border-accent bg-accent text-accent-foreground inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold tracking-[0.08em] uppercase shadow-[inset_0_1px_0_var(--secondary)]">
          <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
          Live update
        </span>
      </CardHeader>

      <CardContent className="bg-card p-3 sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
          <div className="space-y-3">
            <fieldset className="border-border bg-card rounded-lg border p-3 shadow-[0_1px_0_var(--secondary)]">
              <legend className="border-border bg-muted text-foreground rounded-md border px-2 py-1 text-[11px] font-bold tracking-[0.08em] uppercase">
                Daily energy target
              </legend>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="border-border bg-background text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border">
                    <Flame className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <Label
                      htmlFor="calories"
                      className="text-foreground text-[12px] font-bold uppercase"
                    >
                      Daily calories
                    </Label>
                    <p className="text-muted-foreground mt-0.5 text-[11px] leading-tight">
                      Total energy goal per day
                    </p>
                  </div>
                </div>
                <div className="relative w-full sm:max-w-[190px]">
                  <Input
                    id="calories"
                    type="number"
                    inputMode="numeric"
                    placeholder="2000"
                    aria-invalid={errors.calories ? "true" : "false"}
                    aria-describedby={errors.calories ? "calories-error" : undefined}
                    {...register("calories")}
                    readOnly
                    aria-readonly="true"
                    className="border-border bg-muted/40 text-foreground h-11 w-full cursor-not-allowed [appearance:textfield] rounded-lg border-2 pr-14 text-right text-lg font-bold tabular-nums shadow-[inset_0_1px_2px_var(--secondary)] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] font-bold uppercase">
                    kcal
                  </span>
                </div>
              </div>
              {errors.calories && (
                <p
                  id="calories-error"
                  role="alert"
                  className="text-danger mt-2 text-[11px] font-bold"
                >
                  {errors.calories.message}
                </p>
              )}
            </fieldset>

            <fieldset className="border-border bg-card rounded-lg border p-3 shadow-[0_1px_0_var(--secondary)]">
              <legend className="border-border bg-muted text-foreground rounded-md border px-2 py-1 text-[11px] font-bold tracking-[0.08em] uppercase">
                Macro targets
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {macroFields.map((field) => {
                  const Icon = field.icon;
                  const errorId = `${field.name}-error`;

                  return (
                    <div
                      key={field.name}
                      className="border-border bg-background rounded-lg border p-2 shadow-[inset_0_1px_0_var(--secondary)]"
                    >
                      <div className="mb-2 flex items-start gap-2">
                        <span className="border-border bg-muted text-primary flex size-7 shrink-0 items-center justify-center rounded-lg border">
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <Label
                            htmlFor={`${field.name}-slider`}
                            className="text-foreground block text-[11px] leading-tight font-bold uppercase"
                          >
                            {field.label}
                          </Label>
                          <p className="text-muted-foreground mt-0.5 text-[10px] leading-tight">
                            {field.hint}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <input
                          type="hidden"
                          {...register(field.name)}
                          value={macroGrams[field.name]}
                          readOnly
                        />
                        <input
                          id={`${field.name}-slider`}
                          data-tour={`goals-${field.name}`}
                          type="range"
                          min={field.min}
                          max={field.max}
                          step={1}
                          value={distribution[field.name]}
                          onChange={(event) =>
                            onDistributionChange(field.name, Number(event.target.value))
                          }
                          aria-label={`${field.label} percentage`}
                          aria-valuetext={`${distribution[field.name]} percent`}
                          className="accent-primary h-2 w-full cursor-pointer"
                        />
                        <div className="text-muted-foreground flex items-center justify-between text-[10px] font-semibold tabular-nums">
                          <span>{field.min}%</span>
                          <span className="text-primary text-sm font-bold">
                            {distribution[field.name]}%
                          </span>
                          <span>{field.max}%</span>
                        </div>
                        <div className="border-border bg-background flex items-center justify-between rounded-md border px-2 py-1.5">
                          <span className="text-muted-foreground text-[10px] font-semibold uppercase">
                            Calculated target
                          </span>
                          <span className="text-foreground text-sm font-bold tabular-nums">
                            {macroGrams[field.name]}g
                          </span>
                        </div>
                      </div>
                      {errors[field.name] && (
                        <p
                          id={errorId}
                          role="alert"
                          className="text-danger mt-1 text-[10px] font-bold"
                        >
                          {errors[field.name]?.message}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <aside
            aria-label="Macro distribution"
            className="border-border bg-card overflow-hidden rounded-xl border shadow-[0_1px_0_var(--secondary)]"
          >
            <div className="border-border bg-muted flex items-center gap-2 border-b px-2 py-1.5">
              <span className="border-border bg-accent text-accent-foreground flex size-6 shrink-0 items-center justify-center rounded-lg border">
                <Calculator className="size-3.5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-foreground text-[11px] font-bold tracking-[0.08em] uppercase">
                  Macro distribution
                </h3>
                <p className="text-muted-foreground text-[10px] leading-tight">
                  Calculated from your targets
                </p>
              </div>
            </div>

            <div className="p-3">
              <div
                aria-live="polite"
                className="border-border bg-background mb-3 rounded-lg border p-2 shadow-[inset_0_1px_0_var(--secondary)]"
              >
                <p className="text-muted-foreground text-[10px] font-bold tracking-[0.08em] uppercase">
                  Macro calories
                </p>
                <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                  {hasMacroValues ? Math.round(totalMacroCal).toLocaleString("en-US") : "—"}{" "}
                  <span className="text-muted-foreground text-[10px] font-bold uppercase">
                    kcal
                  </span>
                </p>
                <p className="text-muted-foreground mt-1 text-[10px] leading-relaxed">
                  From stored goal. Macro grams &amp; split are per-gram; may differ by a few kcal
                  due to rounding.
                </p>
              </div>

              <div className="space-y-3">
                {macroFields.map((field) => {
                  const percentage = distribution[field.name];

                  return (
                    <div key={field.name} className="space-y-1">
                      <div className="text-foreground flex items-center justify-between gap-2 text-[11px] font-bold uppercase">
                        <span>{field.label}</span>
                        <span className="text-muted-foreground tabular-nums">{percentage}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${field.label} distribution`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                        className="border-border bg-muted h-2 w-full overflow-hidden rounded-full border"
                      >
                        <div
                          className="bg-accent h-full rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-muted-foreground border-border mt-4 border-t border-dotted pt-3 text-[10px] leading-relaxed">
                Protein and carbohydrates provide 4 kcal per gram. Fat provides 9 kcal per gram.
              </div>
            </div>
          </aside>
        </div>
      </CardContent>
    </Card>
  );
}
