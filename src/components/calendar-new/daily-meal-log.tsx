"use client";

import { useState } from "react";

import { ClipboardPlus, Trash2 } from "lucide-react";
import { XIcon } from "@/components/ui/x-icon";

import { Button3D } from "react-3d-button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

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

export interface Meal {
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

interface DailyMealLogProps {
  meals: Meal[];
  loading: boolean;
  onDeleteItem?: (itemId: string) => void;
}

export function DailyMealLog({ meals, loading, onDeleteItem }: DailyMealLogProps) {
  const [confirmItemId, setConfirmItemId] = useState<string | null>(null);
  const breakfastMeal = meals.find((m) => m.mealType === "BREAKFAST");
  const lunchMeal = meals.find((m) => m.mealType === "LUNCH");
  const dinnerMeal = meals.find((m) => m.mealType === "DINNER");
  const snackMeal = meals.find((m) => m.mealType === "SNACK");

  const getMealName = (item: MealItem) => {
    return item.food?.name || item.recipe?.name || "Unknown";
  };

  const confirmItem = confirmItemId
    ? meals.flatMap((m) => m.items).find((i) => i.id === confirmItemId)
    : null;
  const confirmItemName = confirmItem ? getMealName(confirmItem) : "Item ini";

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto pr-1 sm:pr-2">
      {loading ? (
        <div className="animate-pulse space-y-4" aria-label="Loading meals">
          {["Breakfast", "Lunch", "Dinner", "Snack"].map((section) => (
            <div key={section} className="border-border bg-background rounded-lg border p-2">
              <div className="bg-muted mb-2 h-4 w-24 rounded" />
              <div className="space-y-2">
                {[1, 2].map((item) => (
                  <div key={item} className="bg-muted h-12 rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {breakfastMeal && breakfastMeal.items.length > 0 ? (
            <MealSection
              title="Breakfast"
              items={breakfastMeal.items}
              total={breakfastMeal.totals?.calories || 0}
              getMealName={getMealName}
              onDeleteRequest={setConfirmItemId}
            />
          ) : (
            <div className="border-border bg-background rounded-lg border p-2 opacity-70 shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-muted-foreground text-xs font-bold tracking-[0.08em] uppercase">
                  Breakfast
                </h4>
              </div>
              <div className="border-border/70 text-muted-foreground flex min-h-9 items-center rounded-lg border border-dashed px-2 text-xs italic">
                No breakfast logged yet
              </div>
            </div>
          )}

          {lunchMeal && lunchMeal.items.length > 0 ? (
            <MealSection
              title="Lunch"
              items={lunchMeal.items}
              total={lunchMeal.totals?.calories || 0}
              getMealName={getMealName}
              onDeleteRequest={setConfirmItemId}
            />
          ) : (
            <div className="border-border bg-background rounded-lg border p-2 opacity-70 shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-muted-foreground text-xs font-bold tracking-[0.08em] uppercase">
                  Lunch
                </h4>
              </div>
              <div className="border-border/70 text-muted-foreground flex min-h-9 items-center rounded-lg border border-dashed px-2 text-xs italic">
                No lunch logged yet
              </div>
            </div>
          )}

          {dinnerMeal && dinnerMeal.items.length > 0 ? (
            <MealSection
              title="Dinner"
              items={dinnerMeal.items}
              total={dinnerMeal.totals?.calories || 0}
              getMealName={getMealName}
              onDeleteRequest={setConfirmItemId}
            />
          ) : (
            <div className="border-border bg-background rounded-lg border p-2 opacity-70 shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-muted-foreground text-xs font-bold tracking-[0.08em] uppercase">
                  Dinner
                </h4>
              </div>
              <div className="border-border/70 text-muted-foreground flex min-h-9 items-center rounded-lg border border-dashed px-2 text-xs italic">
                No dinner logged yet
              </div>
            </div>
          )}

          {snackMeal && snackMeal.items.length > 0 ? (
            <MealSection
              title="Snack"
              items={snackMeal.items}
              total={snackMeal.totals?.calories || 0}
              getMealName={getMealName}
              onDeleteRequest={setConfirmItemId}
            />
          ) : (
            <div className="border-border bg-background rounded-lg border p-2 opacity-70 shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-muted-foreground text-xs font-bold tracking-[0.08em] uppercase">
                  Snack
                </h4>
              </div>
              <div className="border-border/70 text-muted-foreground flex min-h-9 items-center rounded-lg border border-dashed px-2 text-xs italic">
                No snack logged yet
              </div>
            </div>
          )}
        </>
      )}
      {!loading && meals.length === 0 && (
        <aside className="text-foreground flex flex-col justify-center rounded-lg bg-primary/5 p-2.5 dark:bg-primary/25">
          <div className="flex items-start gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary">
              <ClipboardPlus className="size-3" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h4 className="text-primary text-xs font-bold">Why log your meals?</h4>
              <p className="text-muted-foreground mt-0.5 text-[11px] leading-relaxed">
                Recording your meals helps you understand your eating patterns, stay close to your
                goals, and make better choices throughout the day.
              </p>
              <p className="text-primary mt-1.5 text-[10px] font-bold">
                Start with your next meal.
              </p>
            </div>
          </div>
        </aside>
      )}
      {confirmItemId && (
        <Dialog
          open={confirmItemId !== null}
          onOpenChange={(open) => {
            if (!open) setConfirmItemId(null);
          }}
        >
          <DialogContent className="overflow-hidden rounded-xl p-0 sm:max-w-md">
            <div className="p-3">
              {/* Icon */}
              <div className="bg-destructive/10 mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-full">
                <Trash2 className="text-destructive h-7 w-7" />
              </div>

              {/* Title */}
              <h2 className="text-center text-xl font-bold">Hapus Item?</h2>

              {/* Item name */}
              <div className="bg-muted mx-auto mt-3 w-full max-w-[260px] rounded-xl px-4 py-2.5 text-center">
                <p className="text-foreground truncate text-sm font-semibold">{confirmItemName}</p>
              </div>

              <p className="text-muted-foreground mx-auto mt-2 max-w-[260px] text-center text-sm leading-relaxed">
                Apakah Anda yakin ingin menghapus item ini dari catatan makan? Tindakan ini{" "}
                <span className="font-semibold">tidak dapat dibatalkan</span>.
              </p>

              {/* Buttons */}
              <div className="mt-4 flex gap-3">
                <Button3D
                  type="secondary"
                  size="md"
                  rounded="lg"
                  onPress={() => setConfirmItemId(null)}
                  className="nutrilog-3d-button flex-1"
                >
                  Batal
                </Button3D>
                <Button3D
                  type="danger"
                  size="md"
                  rounded="lg"
                  onPress={() => {
                    onDeleteItem?.(confirmItemId);
                    setConfirmItemId(null);
                  }}
                  before={<Trash2 className="size-4" aria-hidden="true" />}
                  className="nutrilog-3d-button flex-1"
                >
                  Hapus
                </Button3D>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

interface MealSectionProps {
  title: string;
  items: MealItem[];
  total: number;
  getMealName: (item: MealItem) => string;
  onDeleteRequest?: (itemId: string) => void;
}

function MealSection({ title, items, total, getMealName, onDeleteRequest }: MealSectionProps) {
  return (
    <div className="border-border bg-background rounded-lg border p-2 shadow-[inset_0_1px_0_var(--secondary)]">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-foreground flex items-center gap-2 text-xs font-bold tracking-[0.08em] uppercase">
          <span className="bg-accent size-1.5 rounded-full" aria-hidden="true" />
          {title}
        </h4>
        <span className="border-primary/20 bg-primary/5 text-primary rounded-full border px-2 py-1 text-[11px] font-bold tabular-nums">
          {Math.round(total)} kcal
        </span>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="border-border bg-card hover:bg-muted/30 flex items-center gap-2 rounded-lg border p-2 shadow-[inset_0_1px_0_var(--secondary)] transition-colors"
          >
            <div className="min-w-0 flex-1">
              <div className="text-foreground truncate text-sm leading-tight font-semibold">
                {getMealName(item)}
              </div>
              <div className="text-muted-foreground mt-1 truncate text-xs leading-tight">
                Protein: {Math.round(item.protein)}g &middot; Carbs: {Math.round(item.carbs)}g
                &middot; Fat: {Math.round(item.fat)}g
              </div>
            </div>
            <div className="text-muted-foreground shrink-0 font-mono text-xs font-semibold tabular-nums">
              {Math.round(item.calories)} kcal
            </div>
            {onDeleteRequest && (
              <button
                type="button"
                onClick={() => onDeleteRequest(item.id)}
                aria-label={`Delete ${getMealName(item)}`}
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors"
              >
                <XIcon size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
