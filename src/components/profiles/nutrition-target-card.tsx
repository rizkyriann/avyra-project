"use client";

import { Flame, Lightbulb, Pencil, Target } from "lucide-react";
import { Button3D } from "react-3d-button";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface NutritionGoal {
  id: string;
  profileId: string;
  objective: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  effectiveFrom: Date;
}

interface NutritionTargetCardProps {
  goal: NutritionGoal | null;
}

const objectiveLabels: Record<string, string> = {
  LOSE: "Menurunkan berat",
  MAINTAIN: "Menjaga berat",
  GAIN: "Menaikkan berat",
};

const macroLabels = [
  ["Protein", "protein"],
  ["Karbo", "carbs"],
  ["Lemak", "fat"],
] as const;

export default function NutritionTargetCard({ goal }: NutritionTargetCardProps) {
  return (
    <Card className="border-muted bg-card text-foreground ring-muted/50 h-full gap-0 overflow-hidden rounded-xl border-2 py-0 shadow-lg ring-2 xl:sticky xl:top-24">
      <CardHeader className="border-primary bg-primary text-primary-foreground flex flex-col gap-2 rounded-t-xl border-b-2 px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <Target className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-primary-foreground text-[13px] font-bold tracking-[0.08em] uppercase">
              Target nutrisi
            </CardTitle>
            <CardDescription className="text-primary-foreground/80 mt-0.5 text-[11px] leading-tight">
              Target harian untuk memantau asupan nutrisi.
            </CardDescription>
          </div>
        </div>
        <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold tracking-[0.08em] whitespace-nowrap uppercase">
          <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
          Daily plan
        </span>
      </CardHeader>

      <CardContent className="bg-card flex flex-1 flex-col p-3 sm:p-4">
        {goal ? (
          <>
            <div className="border-primary/20 bg-primary/5 flex items-center justify-between gap-3 rounded-lg border p-3 shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="min-w-0">
                <p className="text-muted-foreground text-[10px] font-bold tracking-[0.08em] uppercase">
                  Fokus saat ini
                </p>
                <h4 className="text-foreground mt-0.5 truncate text-sm font-semibold">
                  {objectiveLabels[goal.objective] ?? goal.objective}
                </h4>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-right">
                <Flame className="text-primary size-4" aria-hidden="true" />
                <div>
                  <p className="text-muted-foreground text-[10px] font-medium uppercase">Kalori</p>
                  <p className="text-primary text-lg font-bold tabular-nums">
                    {Math.round(goal.calories).toLocaleString("id-ID")}
                    <span className="text-muted-foreground ml-1 text-[10px] font-medium">kkal</span>
                  </p>
                </div>
              </div>
            </div>

            <dl className="border-border/70 mt-3 mb-2 grid grid-cols-3 divide-x border-y py-2 text-center">
              {macroLabels.map(([label, key]) => (
                <div key={key} className="px-1">
                  <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                    {label}
                  </dt>
                  <dd className="text-foreground mt-0.5 text-sm font-semibold tabular-nums">
                    {Math.round(Number(goal[key]))} g
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mb-1 flex justify-center">
              <Button3D
                type="success"
                size="lg"
                rounded="lg"
                href="/settings/goals"
                before={<Pencil className="size-3.5" aria-hidden="true" />}
                className="nutrilog-3d-button h-8 w-[220px]"
              >
                Ubah target
              </Button3D>
            </div>
            <aside className="text-foreground bg-primary/5 dark:bg-primary/25 mt-1 flex flex-1 flex-col justify-center rounded-lg p-1">
              <div className="flex items-start gap-1">
                <span className="bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary flex size-7 shrink-0 items-center justify-center rounded-md">
                  <Lightbulb className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h4 className="text-primary text-xs font-bold">Kenapa target penting?</h4>
                  <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                    Target harian membantu Anda memantau progres dan menjaga pola makan tetap
                    konsisten.
                  </p>
                </div>
              </div>
            </aside>
          </>
        ) : (
          <div className="border-border bg-muted/20 rounded-lg border border-dashed px-4 py-5 text-center">
            <span className="bg-primary/10 text-primary mx-auto flex size-9 items-center justify-center rounded-lg">
              <Target className="size-4" aria-hidden="true" />
            </span>
            <h4 className="text-foreground mt-2 text-sm font-semibold">Belum diatur</h4>
            <p className="text-muted-foreground mx-auto mt-1.5 mb-4 max-w-[220px] text-xs leading-relaxed">
              Atur target agar kebutuhan harian Anda tersesuaikan otomatis.
            </p>
            <Button3D
              type="success"
              size="md"
              rounded="lg"
              href="/settings/goals"
              before={<Target className="size-3.5" aria-hidden="true" />}
              className="nutrilog-3d-button min-w-36"
            >
              Atur target
            </Button3D>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
