"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  ChefHat,
  ExternalLink,
  X,
} from "lucide-react";
import { Button3D } from "react-3d-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PublicRecipeDetail } from "./types";

interface CollectionViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipeId: string | null;
  saving: boolean;
  onSave: (recipeId: string) => Promise<void>;
}

const nutritionItems = [
  { key: "caloriesPerServe", label: "Calories", unit: "kcal" },
  { key: "proteinPerServe", label: "Protein", unit: "g" },
  { key: "carbsPerServe", label: "Carbs", unit: "g" },
  { key: "fatPerServe", label: "Fat", unit: "g" },
] as const;

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const error = payload.error;
    if (typeof error === "object" && error !== null && "message" in error) {
      return typeof error.message === "string" ? error.message : fallback;
    }
  }
  return fallback;
}

function formatNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

export function CollectionViewDialog({
  open,
  onOpenChange,
  recipeId,
  saving,
  onSave,
}: CollectionViewDialogProps) {
  const [data, setData] = useState<PublicRecipeDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !recipeId) return;

    let cancelled = false;

    async function loadRecipe() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/v1/recipes/public/${recipeId}`);
        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(errorMessage(payload, "Gagal memuat detail resep."));
        }

        if (!cancelled) setData(payload);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Gagal memuat detail resep.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadRecipe();

    return () => {
      cancelled = true;
    };
  }, [open, recipeId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="border-primary/25 bg-card text-foreground h-[min(900px,calc(100dvh-1rem))] max-h-[calc(100dvh-1rem)] max-w-4xl grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl border-2 p-0 shadow-xl max-sm:w-[calc(100vw-1rem)] [&>button:last-child]:hidden"
      >
        <div className="bg-primary/5 border-border relative shrink-0 border-b px-3 py-2 sm:px-5 sm:py-3">
          <DialogHeader className="space-y-0">
            <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-2.5 pr-8 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:gap-3">
              <div className="border-primary/20 bg-primary/10 text-primary relative flex aspect-square items-center justify-center rounded-lg border shadow-sm">
                <ChefHat className="size-6 sm:size-7" aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <p className="text-primary mb-0.5 flex items-center gap-1 text-[9px] font-bold tracking-[0.14em] uppercase">
                  <BookOpen className="size-3" aria-hidden="true" />
                  Kitchen notebook
                </p>
                <DialogTitle className="text-foreground max-w-2xl text-lg leading-tight font-bold tracking-tight sm:text-xl">
                  {loading ? "Memuat resep..." : (data?.name ?? "Detail resep")}
                </DialogTitle>
                {data && (data.totalServings != null || data.cookedWeightGrams != null) && (
                  <div className="text-muted-foreground mt-1.5 flex flex-wrap gap-1 text-[10px]">
                    {data.totalServings != null && (
                      <span className="border-primary/20 bg-card rounded-full border px-1.5 py-0.5">
                        {data.totalServings} servings
                      </span>
                    )}
                    {data.cookedWeightGrams != null && (
                      <span className="border-primary/20 bg-card rounded-full border px-1.5 py-0.5">
                        {formatNumber(data.cookedWeightGrams)} g cooked
                      </span>
                    )}
                  </div>
                )}
              </div>

              {data && (data.sourceSiteName || data.sourceUrl) && (
                <div className="col-start-2 flex min-w-0 flex-col items-start gap-1.5 sm:col-start-auto sm:items-end sm:justify-self-end">
                  {data.sourceSiteName && (
                    <span className="bg-primary text-primary-foreground inline-flex max-w-44 truncate rounded-full px-3 py-1 text-xs font-semibold">
                      {data.sourceSiteName}
                    </span>
                  )}
                  {data.sourceUrl && (
                    <a
                      href={data.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open recipe source URL"
                      className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline"
                    >
                      Open URL
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </DialogHeader>
          <DialogClose
            className="text-muted-foreground hover:bg-card hover:text-foreground absolute top-2 right-2 flex size-9 items-center justify-center rounded-full transition-colors"
            aria-label="Tutup resep"
          >
            <X className="size-3.5" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-1">
          {loading && (
            <div className="animate-pulse space-y-5" aria-label="Memuat resep">
              <div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="bg-muted h-14 rounded-xl" />
                ))}
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((item) => (
                    <div key={item} className="bg-muted h-14 rounded-lg" />
                  ))}
                </div>
                <div className="bg-muted h-44 rounded-xl" />
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="border-danger/20 bg-danger/5 text-danger rounded-xl border p-8 text-center">
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {!loading && !error && data && (
            <div className="space-y-5">
              <section aria-labelledby="public-recipe-nutrition-heading" className="mx-auto w-full max-w-2xl">
                <div className="mb-2 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-primary text-[10px] font-bold tracking-[0.16em] uppercase">
                      The essentials
                    </p>
                    <h3 id="public-recipe-nutrition-heading" className="text-lg font-bold tracking-tight">
                      Nutrition snapshot
                    </h3>
                  </div>
                  <span className="text-muted-foreground text-xs">Per serving</span>
                </div>
                <dl className="border-primary/20 bg-primary/10 grid w-full grid-cols-2 overflow-hidden rounded-xl border shadow-md sm:grid-cols-4">
                  {nutritionItems.map(({ key, label, unit }, index) => (
                    <div
                      key={key}
                      className={`min-w-0 px-3 py-2 text-center sm:px-4 ${index > 0 ? "border-primary/15 border-l" : ""} ${index > 1 ? "border-primary/15 border-t sm:border-t-0" : ""}`}
                    >
                      <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                        {label}
                      </dt>
                      <dd className="text-foreground mt-0.5 text-sm font-bold tabular-nums">
                        {formatNumber(data[key])} <span className="text-xs font-medium">{unit}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
                <section aria-labelledby="public-recipe-ingredients-heading">
                  <div className="mb-2 flex items-end justify-between gap-3">
                    <h3
                      id="public-recipe-ingredients-heading"
                      className="bg-primary text-primary-foreground inline-flex rounded-full px-3 py-1 text-xs font-bold tracking-wide"
                    >
                      Ingredients
                    </h3>
                    <span className="text-muted-foreground text-xs">{data.ingredients.length} items</span>
                  </div>

                  {data.ingredients.length === 0 ? (
                    <div className="border-border text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm shadow-md">
                      Belum ada bahan.
                    </div>
                  ) : (
                    <ol className="border-border divide-border/70 bg-card divide-y overflow-hidden rounded-xl border shadow-md">
                      {data.ingredients.map((ingredient, index) => (
                        <li
                          key={`${ingredient.foodId ?? "source"}-${index}`}
                          className="flex items-center gap-3 px-3.5 py-3"
                        >
                          <span className="text-primary w-7 shrink-0 text-xs font-bold tabular-nums">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-foreground truncate text-sm font-semibold">
                              {ingredient.foodName ?? ingredient.sourceText ?? ingredient.normalizedName ?? "Ingredient"}
                            </p>
                            {ingredient.sourceText && ingredient.foodName && ingredient.sourceText !== ingredient.foodName && (
                              <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
                                {ingredient.sourceText}
                              </p>
                            )}
                          </div>
                          <span className="text-primary shrink-0 text-xs font-bold tabular-nums">
                            {ingredient.weightGrams != null
                              ? `${formatNumber(ingredient.weightGrams)} g`
                              : (ingredient.quantityText ?? "As sourced")}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>

                {data.description && (
                  <div>
                    <div className="mb-2">
                      <h3
                        id="public-recipe-description-heading"
                        className="bg-primary text-primary-foreground inline-flex rounded-full px-3 py-1 text-xs font-bold tracking-wide"
                      >
                        How to make
                      </h3>
                    </div>
                    <section
                      aria-labelledby="public-recipe-description-heading"
                      className="border-primary/20 bg-primary/5 overflow-hidden rounded-xl border px-4 py-4 shadow-md sm:px-5 sm:py-5"
                    >
                      <p className="text-foreground text-sm leading-7 whitespace-pre-line break-words">
                        {data.description}
                      </p>
                    </section>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {!loading && !error && data && (
          <DialogFooter className="border-border bg-card flex shrink-0 flex-row justify-end gap-2 border-t px-4 py-1.5 sm:px-6">
            <Button3D
              type="success"
              size="md"
              rounded="lg"
              disabled={saving}
              loading={saving}
              loadingText="Menyimpan..."
              onPress={() => void onSave(data.id)}
              className="nutrilog-3d-button"
            >
              Simpan ke resep saya
            </Button3D>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
