"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Check, ExternalLink, FileText, Link2, Loader2, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RecipeImportIngredient {
  sourceIndex: number;
  sourceText: string;
  normalizedName: string;
  quantityText: string;
}

type NutritionField = "calories" | "protein" | "carbs" | "fat" | "fiber" | "sugar" | "sodium";
type NutritionDraft = Record<NutritionField, string>;

interface RecipeImportPreview {
  schemaVersion: 2;
  previewId: string;
  expiresAt: string;
  sourceTitle: string;
  sourceInstructions: string;
  sourceRawText: string | null;
  sourceSiteName: string | null;
  sourceUrl: string | null;
  sourceServingsText: string | null;
  recipe: {
    name: string;
    description: string | null;
    totalServings: number;
    cookedWeightGrams: number;
  };
  ingredients: RecipeImportIngredient[];
  nutritionEstimate: {
    wholeRecipe: Record<NutritionField, number>;
    perServing: Record<NutritionField, number>;
    per100g: Record<NutritionField, number>;
    confidence: number;
    assumptions: string[];
    isEstimated: true;
  };
  duplicateWarning: { recipeId: string; recipeName: string } | null;
}

interface RecipeImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPublished: (message: string) => void;
}

function formatNumber(value: number, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

const nutritionFieldMeta: Array<{ field: NutritionField; label: string; unit: string }> = [
  { field: "calories", label: "Calories", unit: "kcal" },
  { field: "protein", label: "Protein", unit: "g" },
  { field: "carbs", label: "Carbs", unit: "g" },
  { field: "fat", label: "Fat", unit: "g" },
  { field: "fiber", label: "Fiber", unit: "g" },
  { field: "sugar", label: "Sugar", unit: "g" },
  { field: "sodium", label: "Sodium", unit: "mg" },
];

function scaleNutrition(values: Record<NutritionField, number>, factor: number) {
  return Object.fromEntries(
    nutritionFieldMeta.map(({ field }) => [field, values[field] * factor]),
  ) as Record<NutritionField, number>;
}

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const error = payload.error;
    if (typeof error === "object" && error !== null && "message" in error) {
      return typeof error.message === "string" ? error.message : fallback;
    }
  }
  return fallback;
}

export function RecipeImportDialog({ open, onOpenChange, onPublished }: RecipeImportDialogProps) {
  const [inputType, setInputType] = useState<"TEXT" | "URL">("TEXT");
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [attributionUrl, setAttributionUrl] = useState("");
  const [preview, setPreview] = useState<RecipeImportPreview | null>(null);
  const [recipeName, setRecipeName] = useState("");
  const [recipeDescription, setRecipeDescription] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [totalServings, setTotalServings] = useState("");
  const [cookedWeightGrams, setCookedWeightGrams] = useState("");
  const [nutrition, setNutrition] = useState<NutritionDraft | null>(null);
  const [nutritionConfidence, setNutritionConfidence] = useState("");
  const [nutritionNote, setNutritionNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = loading || publishing;
  const draftNutritionValues = nutrition
    ? (Object.fromEntries(
        Object.entries(nutrition).map(([field, value]) => [field, Number(value)]),
      ) as Record<NutritionField, number>)
    : null;
  const derivedNutrition =
    draftNutritionValues && Number(totalServings) > 0 && Number(cookedWeightGrams) > 0
      ? {
          perServing: scaleNutrition(draftNutritionValues, 1 / Number(totalServings)),
          per100g: scaleNutrition(draftNutritionValues, 100 / Number(cookedWeightGrams)),
        }
      : null;

  function resetDialog() {
    setInputType("TEXT");
    setText("");
    setSourceUrl("");
    setAttributionUrl("");
    setPreview(null);
    setRecipeName("");
    setRecipeDescription("");
    setPhotoUrl("");
    setTotalServings("");
    setCookedWeightGrams("");
    setNutrition(null);
    setNutritionConfidence("");
    setNutritionNote("");
    setError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) resetDialog();
    onOpenChange(nextOpen);
  }

  function applyPreview(nextPreview: RecipeImportPreview) {
    setPreview(nextPreview);
    setRecipeName(nextPreview.recipe.name);
    setRecipeDescription(nextPreview.recipe.description ?? "");
    setTotalServings(nextPreview.recipe.totalServings.toString());
    setCookedWeightGrams(nextPreview.recipe.cookedWeightGrams.toString());
    setNutrition(
      Object.fromEntries(
        Object.entries(nextPreview.nutritionEstimate.wholeRecipe).map(([field, value]) => [field, value.toString()]),
      ) as NutritionDraft,
    );
    setNutritionConfidence(nextPreview.nutritionEstimate.confidence.toString());
    setNutritionNote(nextPreview.nutritionEstimate.assumptions.join(" "));
  }

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const body =
        inputType === "TEXT"
          ? {
              inputType,
              text: text.trim(),
              ...(attributionUrl.trim() ? { attributionUrl: attributionUrl.trim() } : {}),
            }
          : { inputType, sourceUrl: sourceUrl.trim() };
      const response = await fetch("/api/v1/admin/recipes/import/preview/v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorMessage(payload, "Preview recipe gagal dibuat."));
      applyPreview(payload as RecipeImportPreview);
    } catch (previewError) {
      setError(previewError instanceof Error ? previewError.message : "Preview recipe gagal dibuat.");
    } finally {
      setLoading(false);
    }
  }

  function updateNutrition(field: NutritionField, value: string) {
    setNutrition((current) => (current ? { ...current, [field]: value } : current));
  }

  async function publishRecipe() {
    if (!preview || !nutrition) return;
    setError(null);

    const servingValue = Number(totalServings);
    const weightValue = Number(cookedWeightGrams);
    const nutritionValues = Object.fromEntries(
      Object.entries(nutrition).map(([field, value]) => [field, Number(value)]),
    ) as Record<NutritionField, number>;
    const invalidNutrition = Object.values(nutritionValues).some(
      (value) => !Number.isFinite(value) || value < 0,
    );
    if (!recipeName.trim() || !Number.isInteger(servingValue) || servingValue <= 0 || !Number.isFinite(weightValue) || weightValue <= 0 || invalidNutrition) {
      setError("Lengkapi nama, basis nutrisi, dan semua angka nutrisi.");
      return;
    }
    const confidenceValue = Number(nutritionConfidence);
    if (!Number.isFinite(confidenceValue) || confidenceValue < 0 || confidenceValue > 1) {
      setError("Confidence harus berada di antara 0 dan 1.");
      return;
    }

    setPublishing(true);
    try {
      const response = await fetch("/api/v1/admin/recipes/import/publish/v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previewId: preview.previewId,
          recipe: {
            name: recipeName.trim(),
            description: recipeDescription.trim() || null,
            photoUrl: photoUrl.trim() || null,
            totalServings: servingValue,
            cookedWeightGrams: weightValue,
          },
          nutrition: {
            wholeRecipe: nutritionValues,
            confidence: confidenceValue,
            note: nutritionNote.trim() || null,
          },
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorMessage(payload, "Recipe gagal dipublish."));

      handleOpenChange(false);
      onPublished("Recipe berhasil diimport dan dipublish ke koleksi publik.");
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Recipe gagal dipublish.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="h-[min(900px,calc(100dvh-1rem))] max-h-[calc(100dvh-1rem)] overflow-hidden rounded-2xl p-0 max-sm:w-[calc(100vw-1rem)] sm:max-w-5xl [&>button.absolute]:hidden">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-border bg-card flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                <Sparkles className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-primary mb-0.5 text-[9px] font-bold tracking-[0.14em] uppercase">AI recipe import</p>
                <h2 className="truncate text-base font-semibold">Import recipe source</h2>
                 <p className="text-muted-foreground truncate text-xs">AI mengekstrak sumber dan nutrisi. Admin tetap menentukan hasil akhir.</p>
              </div>
            </div>
            <button type="button" onClick={() => handleOpenChange(false)} aria-label="Close recipe import" className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-full">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-background min-h-0 flex-1 overflow-y-auto">
            {!preview ? (
              <form onSubmit={handlePreview} className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
                <div className="bg-primary/5 border-primary/20 rounded-xl border p-4 text-sm">
                  <p className="font-semibold">Source content remains unchanged</p>
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">Recipe asli disimpan terpisah dari Food mapping dan angka gram internal. Jangan memasukkan credential atau data pribadi.</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setInputType("TEXT")} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium ${inputType === "TEXT" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}>
                    <FileText className="size-4" /> Paste text
                  </button>
                  <button type="button" onClick={() => setInputType("URL")} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium ${inputType === "URL" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}>
                    <Link2 className="size-4" /> Fetch URL
                  </button>
                </div>
                {inputType === "TEXT" ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="recipe-import-text">Recipe source text</Label>
                      <textarea id="recipe-import-text" value={text} onChange={(event) => setText(event.target.value)} maxLength={20000} rows={14} placeholder="Paste title, ingredients, servings, and cooking instructions..." className="border-input bg-background focus:border-ring focus:ring-ring/30 w-full resize-y rounded-lg border px-3 py-2 text-sm outline-none focus:ring-3" required />
                      <p className="text-muted-foreground text-right text-[11px]">{text.length.toLocaleString()}/20,000</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="recipe-import-attribution">Attribution URL (optional)</Label>
                      <Input id="recipe-import-attribution" value={attributionUrl} onChange={(event) => setAttributionUrl(event.target.value)} placeholder="https://example.com/recipe" className="h-9" />
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="recipe-import-url">Recipe URL</Label>
                    <Input id="recipe-import-url" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://example.com/recipe" className="h-10" required />
                    <p className="text-muted-foreground text-xs">Only HTTP(S) pages containing a readable Recipe source are accepted.</p>
                  </div>
                )}
                {error && <p role="alert" className="border-destructive/25 bg-destructive/10 text-destructive rounded-lg border px-3 py-2 text-xs">{error}</p>}
                <div className="flex justify-end">
                  <Button type="submit" disabled={loading || (inputType === "TEXT" ? !text.trim() : !sourceUrl.trim())}>
                    {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                    {loading ? "Extracting..." : "Create preview"}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-5 p-4 sm:p-5">
                <section className="border-border bg-card rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-primary text-[10px] font-bold tracking-[0.14em] uppercase">Source review</p>
                      <h3 className="mt-1 text-lg font-semibold">{preview.sourceTitle}</h3>
                      <p className="text-muted-foreground mt-1 text-xs">{preview.sourceServingsText ?? "Serving text not detected"}{preview.sourceSiteName ? ` · ${preview.sourceSiteName}` : ""}</p>
                    </div>
                    {preview.sourceUrl && <a href={preview.sourceUrl} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline underline-offset-2"><ExternalLink className="size-3.5" /> Source</a>}
                  </div>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div>
                      <Label htmlFor="import-recipe-description" className="text-muted-foreground mb-1 block text-[10px] font-bold tracking-wider uppercase">Original instructions</Label>
                      <textarea
                        id="import-recipe-description"
                        value={recipeDescription}
                        onChange={(event) => setRecipeDescription(event.target.value)}
                        maxLength={1000}
                        rows={8}
                        className="border-input bg-background focus:border-ring focus:ring-ring/30 w-full resize-y rounded-lg border px-3 py-2 text-sm leading-relaxed outline-none focus:ring-3"
                      />
                      <p className="text-muted-foreground mt-1 text-right text-[11px]">{recipeDescription.length.toLocaleString()}/1,000</p>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-3 text-xs">
                      <p className="font-semibold">Review rules</p>
                      <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-4">
                        <li>Source ingredients stay unchanged and are published without Food mapping.</li>
                        <li>AI nutrition remains explicitly labeled as estimated.</li>
                        <li>Review the whole-recipe values before publishing.</li>
                      </ul>
                    </div>
                  </div>
                </section>

                {preview.duplicateWarning && <p className="border-warning/30 bg-warning/10 text-warning rounded-lg border px-3 py-2 text-xs">Duplicate warning: an active public recipe named <strong>{preview.duplicateWarning.recipeName}</strong> has the same source URL and content hash. You can still publish.</p>}

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
                  <section className="border-border bg-card overflow-hidden rounded-xl border">
                    <div className="border-border flex items-center justify-between border-b px-4 py-3">
                      <div><p className="text-sm font-semibold">Source ingredients</p><p className="text-muted-foreground mt-0.5 text-xs">Read-only source rows. No Food mapping required.</p></div>
                      <span className="text-muted-foreground text-xs">{preview.ingredients.length} rows</span>
                    </div>
                    <div className="divide-border divide-y">
                      {preview.ingredients.map((ingredient) => <div key={ingredient.sourceIndex} className="flex items-start gap-3 p-4">
                        <span className="bg-primary/10 text-primary mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">{ingredient.sourceIndex + 1}</span>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium">{ingredient.sourceText}</p><p className="text-muted-foreground mt-0.5 text-xs">{ingredient.normalizedName}{ingredient.quantityText ? ` · ${ingredient.quantityText}` : ""}</p></div>
                        <span className="bg-warning/15 text-warning shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold">Source only</span>
                      </div>)}
                    </div>
                  </section>

                  <aside className="space-y-4">
                    <section className="border-border bg-card rounded-xl border p-4">
                      <p className="text-sm font-semibold">Publish details</p>
                      <div className="mt-3 space-y-3">
                        <div className="space-y-1.5"><Label htmlFor="import-recipe-name">Display name</Label><Input id="import-recipe-name" value={recipeName} onChange={(event) => setRecipeName(event.target.value)} maxLength={150} className="h-9 text-sm" /></div>
                        <div className="space-y-1.5"><Label htmlFor="import-recipe-photo-url">Image URL (optional)</Label><Input id="import-recipe-photo-url" type="url" value={photoUrl} onChange={(event) => setPhotoUrl(event.target.value)} placeholder="https://i.ibb.co/.../recipe.png" className="h-9 text-sm" /></div>
                        <div className="grid grid-cols-2 gap-2"><div className="space-y-1.5"><Label htmlFor="import-total-servings">Total servings</Label><Input id="import-total-servings" type="number" min="1" step="1" value={totalServings} onChange={(event) => setTotalServings(event.target.value)} className="h-9 text-sm" /></div><div className="space-y-1.5"><Label htmlFor="import-cooked-weight">Cooked weight (g)</Label><Input id="import-cooked-weight" type="number" min="1" step="any" value={cookedWeightGrams} onChange={(event) => setCookedWeightGrams(event.target.value)} className="h-9 text-sm" /></div></div>
                      </div>
                    </section>
                    <section className="border-primary/20 bg-primary/5 rounded-xl border p-4">
                      <div className="flex items-center justify-between"><p className="text-primary text-sm font-semibold">AI whole-recipe nutrition</p><span className="text-warning text-[10px] font-semibold uppercase">Estimated</span></div>
                      {nutrition && <div className="mt-3 grid grid-cols-2 gap-2">{nutritionFieldMeta.map(({ field, label, unit }) => <div key={field} className="space-y-1"><Label htmlFor={`import-nutrition-${field}`} className="text-muted-foreground text-[10px] uppercase">{label} ({unit})</Label><Input id={`import-nutrition-${field}`} type="number" min="0" step="any" value={nutrition[field]} onChange={(event) => updateNutrition(field, event.target.value)} className="h-8 bg-card text-right text-xs" /></div>)}</div>}
                      <div className="mt-3 space-y-1.5"><Label htmlFor="import-nutrition-confidence">Confidence (0-1)</Label><Input id="import-nutrition-confidence" type="number" min="0" max="1" step="0.01" value={nutritionConfidence} onChange={(event) => setNutritionConfidence(event.target.value)} className="h-8 bg-card text-sm" /></div>
                      <div className="mt-3 space-y-1.5"><Label htmlFor="import-nutrition-note">Review note</Label><textarea id="import-nutrition-note" value={nutritionNote} onChange={(event) => setNutritionNote(event.target.value)} maxLength={500} rows={3} className="border-input bg-card focus:border-ring w-full resize-y rounded-md border px-2 py-1.5 text-xs outline-none" placeholder="Assumptions or review notes" /></div>
                      <div className="border-border mt-4 border-t pt-3"><p className="text-muted-foreground mb-2 text-[10px] font-bold tracking-wider uppercase">Derived values</p><div className="grid grid-cols-2 gap-2">{[
                        { label: "Per serving", values: derivedNutrition?.perServing ?? preview.nutritionEstimate.perServing },
                        { label: "Per 100 g", values: derivedNutrition?.per100g ?? preview.nutritionEstimate.per100g },
                      ].map(({ label, values }) => <div key={label} className="bg-card rounded-md border px-2 py-2"><p className="text-muted-foreground text-[9px] uppercase">{label}</p><p className="mt-1 text-xs font-bold">{formatNumber(values.calories, 0)} kcal</p><p className="text-muted-foreground text-[10px]">P {formatNumber(values.protein)} · C {formatNumber(values.carbs)} · F {formatNumber(values.fat)}</p></div>)}</div></div>
                    </section>
                  </aside>
                </div>
                {error && <p role="alert" className="border-destructive/25 bg-destructive/10 text-destructive rounded-lg border px-3 py-2 text-xs">{error}</p>}
              </div>
            )}
          </div>

          {preview && <div className="bg-card border-border flex shrink-0 items-center justify-between gap-2 border-t px-4 py-2 sm:px-5"><Button type="button" variant="outline" onClick={() => setPreview(null)} disabled={busy}>Back to source</Button><Button type="button" onClick={() => void publishRecipe()} disabled={busy || !nutrition}>{publishing ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{publishing ? "Publishing..." : "Publish public recipe"}</Button></div>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
