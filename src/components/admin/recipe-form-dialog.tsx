"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChefHat, Check, Loader2, Plus, Search, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateRecipeNutrition } from "@/lib/services/nutrition";

export interface AdminFoodOption {
  id: string;
  name: string;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

export interface AdminRecipeIngredient {
  foodId: string;
  foodName: string;
  weightGrams: number;
  food: AdminFoodOption;
}

export interface AdminRecipeDetail {
  id: string;
  name: string;
  photoUrl: string | null;
  description: string | null;
  totalServings: number | null;
  cookedWeightGrams: number | null;
  ingredients: AdminRecipeIngredient[];
}

interface RecipeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipe: AdminRecipeDetail | null;
  onSaved: (message: string) => void;
}

type ServingBasis = "servings" | "weight";

interface RecipeFormState {
  name: string;
  photoUrl: string;
  description: string;
  basis: ServingBasis;
  totalServings: string;
  cookedWeightGrams: string;
  ingredients: AdminRecipeIngredient[];
}

const PHOTO_OPTIONS = ["/food1.jpg", "/food2.jpg", "/food3.jpg", "/food4.jpg"];

const EMPTY_FORM: RecipeFormState = {
  name: "",
  photoUrl: "/food1.jpg",
  description: "",
  basis: "servings",
  totalServings: "1",
  cookedWeightGrams: "",
  ingredients: [],
};

function formatNumber(value: number, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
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

function initialFormFromRecipe(recipe: AdminRecipeDetail | null): RecipeFormState {
  if (!recipe) return EMPTY_FORM;

  return {
    name: recipe.name,
    photoUrl: recipe.photoUrl ?? "/food1.jpg",
    description: recipe.description ?? "",
    basis: recipe.totalServings != null ? "servings" : "weight",
    totalServings: recipe.totalServings != null ? String(recipe.totalServings) : "",
    cookedWeightGrams: recipe.cookedWeightGrams != null ? String(recipe.cookedWeightGrams) : "",
    ingredients: recipe.ingredients,
  };
}

export function RecipeFormDialog({ open, onOpenChange, recipe, onSaved }: RecipeFormDialogProps) {
  const [form, setForm] = useState<RecipeFormState>(() => initialFormFromRecipe(recipe));
  const [foodSearch, setFoodSearch] = useState("");
  const [foods, setFoods] = useState<AdminFoodOption[]>([]);
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(async () => {
      setLoadingFoods(true);

      try {
        const params = new URLSearchParams({ limit: "20", userId: "null" });
        if (foodSearch.trim()) params.set("search", foodSearch.trim());

        const response = await fetch(`/api/v1/admin/foods?${params.toString()}`);
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(errorMessage(payload, "Food gagal dimuat."));

        setFoods(Array.isArray(payload?.data) ? payload.data : []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Food gagal dimuat.");
      } finally {
        setLoadingFoods(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [foodSearch, open]);

  function updateForm<K extends keyof RecipeFormState>(field: K, value: RecipeFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function selectBasis(basis: ServingBasis) {
    setForm((current) => ({
      ...current,
      basis,
      totalServings: basis === "servings" ? current.totalServings || "1" : "",
      cookedWeightGrams: basis === "weight" ? current.cookedWeightGrams : "",
    }));
  }

  function addIngredient(food: AdminFoodOption) {
    if (form.ingredients.some((ingredient) => ingredient.foodId === food.id)) {
      setError("Food tersebut sudah ditambahkan ke recipe.");
      return;
    }

    setForm((current) => ({
      ...current,
      ingredients: [
        ...current.ingredients,
        { foodId: food.id, foodName: food.name, weightGrams: food.servingWeight, food },
      ],
    }));
    setFoodSearch("");
    setError(null);
  }

  function updateIngredientWeight(foodId: string, value: string) {
    const weightGrams = Number(value);
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient) =>
        ingredient.foodId === foodId
          ? { ...ingredient, weightGrams: Number.isFinite(weightGrams) ? weightGrams : 0 }
          : ingredient,
      ),
    }));
  }

  function removeIngredient(foodId: string) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter((ingredient) => ingredient.foodId !== foodId),
    }));
  }

  let nutrition: ReturnType<typeof calculateRecipeNutrition> | null = null;
  if (form.ingredients.length > 0) {
    try {
      nutrition = calculateRecipeNutrition(
        form.ingredients.map((ingredient) => ({
          food: ingredient.food,
          weightGrams: ingredient.weightGrams,
        })),
        {
          totalServings:
            form.basis === "servings" && form.totalServings ? Number(form.totalServings) : null,
          cookedWeightGrams:
            form.basis === "weight" && form.cookedWeightGrams
              ? Number(form.cookedWeightGrams)
              : null,
        },
      );
    } catch {
      nutrition = null;
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const totalServings = form.basis === "servings" ? Number(form.totalServings) : null;
    const cookedWeightGrams = form.basis === "weight" ? Number(form.cookedWeightGrams) : null;

    if (!form.name.trim()) {
      setError("Nama recipe wajib diisi.");
      return;
    }
    if (form.ingredients.length === 0) {
      setError("Recipe harus memiliki minimal satu ingredient.");
      return;
    }
    const invalidServings =
      form.basis === "servings" &&
      (totalServings === null || !Number.isInteger(totalServings) || totalServings <= 0);
    const invalidCookedWeight =
      form.basis === "weight" &&
      (cookedWeightGrams === null || !Number.isFinite(cookedWeightGrams) || cookedWeightGrams <= 0);

    if (invalidServings || invalidCookedWeight) {
      setError("Isi nilai basis recipe dengan angka yang valid.");
      return;
    }
    if (form.ingredients.some((ingredient) => ingredient.weightGrams <= 0)) {
      setError("Berat setiap ingredient harus lebih dari 0 gram.");
      return;
    }

    setSaving(true);

    try {
      const endpoint = recipe ? `/api/v1/admin/recipes/${recipe.id}` : "/api/v1/admin/recipes";
      const response = await fetch(endpoint, {
        method: recipe ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          photoUrl: form.photoUrl || null,
          description: form.description.trim() || null,
          totalServings,
          cookedWeightGrams,
          ingredients: form.ingredients.map((ingredient) => ({
            foodId: ingredient.foodId,
            weightGrams: ingredient.weightGrams,
          })),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorMessage(payload, "Recipe gagal disimpan."));

      onOpenChange(false);
      onSaved(recipe ? "Recipe berhasil diperbarui." : "Recipe berhasil ditambahkan.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Recipe gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(850px,calc(100dvh-2rem))] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl p-0 max-sm:h-[calc(100dvh-1rem)] max-sm:max-h-[calc(100dvh-1rem)] max-sm:w-[calc(100vw-1rem)] sm:max-w-4xl [&>button.absolute]:hidden">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-border bg-card flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                <ChefHat className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-primary mb-0.5 text-[9px] font-bold tracking-[0.14em] uppercase">
                  Public collection
                </p>
                <h2 className="truncate text-base font-semibold">
                  {recipe ? "Edit public recipe" : "Add public recipe"}
                </h2>
                <p className="text-muted-foreground truncate text-xs">
                  Recipe ini akan tampil di koleksi publik.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close recipe form"
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-full transition-colors"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-background min-h-0 flex-1 overflow-y-auto">
            <form id="admin-recipe-form" onSubmit={handleSubmit}>
              <div className="grid items-start gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
                <div className="space-y-6">
                  <section className="space-y-3">
                    <div>
                      <p className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                        Recipe details
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Informasi yang terlihat oleh pengguna.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="admin-recipe-name">Recipe name</Label>
                      <Input
                        id="admin-recipe-name"
                        value={form.name}
                        onChange={(event) => updateForm("name", event.target.value)}
                        placeholder="e.g. Chicken teriyaki bowl"
                        maxLength={150}
                        required
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="admin-recipe-description">Description</Label>
                      <textarea
                        id="admin-recipe-description"
                        value={form.description}
                        onChange={(event) => updateForm("description", event.target.value)}
                        placeholder="Short description (optional)"
                        maxLength={1000}
                        rows={3}
                        className="border-input bg-background focus:border-ring focus:ring-ring/30 w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none focus:ring-3"
                      />
                    </div>
                  </section>

                  <section className="space-y-3">
                    <div>
                      <p className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                        Photo
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Pilih cover dari aset makanan.
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {PHOTO_OPTIONS.map((photoUrl, index) => {
                        const selected = form.photoUrl === photoUrl;

                        return (
                          <button
                            key={photoUrl}
                            type="button"
                            onClick={() => updateForm("photoUrl", photoUrl)}
                            aria-label={`Select food photo ${index + 1}`}
                            aria-pressed={selected}
                            className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-transform hover:scale-[1.02] ${selected ? "border-primary ring-primary/30 ring-2" : "border-border"}`}
                          >
                            <Image
                              src={photoUrl}
                              alt=""
                              fill
                              sizes="90px"
                              className="object-cover"
                            />
                            {selected && (
                              <span className="bg-primary text-primary-foreground absolute top-1 right-1 flex size-5 items-center justify-center rounded-full">
                                <Check className="size-3" aria-hidden="true" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-3">
                    <div>
                      <p className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                        Nutrition basis
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Pilih salah satu basis perhitungan recipe.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => selectBasis("servings")}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors ${form.basis === "servings" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                      >
                        <span className="block text-xs font-semibold">Total servings</span>
                        <span className="mt-0.5 block text-[11px]">Nutrisi per porsi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => selectBasis("weight")}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors ${form.basis === "weight" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                      >
                        <span className="block text-xs font-semibold">Cooked weight</span>
                        <span className="mt-0.5 block text-[11px]">Berat matang total</span>
                      </button>
                    </div>
                    {form.basis === "servings" ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="admin-recipe-servings">Number of servings</Label>
                        <Input
                          id="admin-recipe-servings"
                          type="number"
                          min="1"
                          max="100"
                          step="1"
                          value={form.totalServings}
                          onChange={(event) => updateForm("totalServings", event.target.value)}
                          className="h-10"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Label htmlFor="admin-recipe-cooked-weight">Cooked weight (g)</Label>
                        <Input
                          id="admin-recipe-cooked-weight"
                          type="number"
                          min="1"
                          max="50000"
                          step="any"
                          value={form.cookedWeightGrams}
                          onChange={(event) => updateForm("cookedWeightGrams", event.target.value)}
                          className="h-10"
                        />
                      </div>
                    )}
                  </section>
                </div>

                <div className="lg:border-border min-w-0 space-y-5 lg:border-l lg:pl-5">
                  <section className="space-y-3">
                    <div>
                      <p className="text-muted-foreground text-[10px] font-bold tracking-[0.14em] uppercase">
                        Ingredients
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Hanya food publik yang dapat digunakan.
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                      <Input
                        value={foodSearch}
                        onChange={(event) => setFoodSearch(event.target.value)}
                        placeholder="Search public foods..."
                        aria-label="Search public foods"
                        className="h-9 pl-8 text-xs"
                      />
                    </div>
                    <div className="border-border bg-muted/20 max-h-40 overflow-y-auto rounded-lg border">
                      {loadingFoods ? (
                        <p className="text-muted-foreground px-3 py-4 text-center text-xs">
                          Loading foods...
                        </p>
                      ) : foods.length === 0 ? (
                        <p className="text-muted-foreground px-3 py-4 text-center text-xs">
                          No public foods found.
                        </p>
                      ) : (
                        <div className="divide-border/70 divide-y">
                          {foods.map((food) => {
                            const selected = form.ingredients.some(
                              (ingredient) => ingredient.foodId === food.id,
                            );

                            return (
                              <button
                                key={food.id}
                                type="button"
                                disabled={selected}
                                onClick={() => addIngredient(food)}
                                className="hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                                  {food.name}
                                </span>
                                <span className="text-muted-foreground shrink-0 text-[11px] tabular-nums">
                                  {formatNumber(food.calories, 0)} kcal / {food.servingWeight}g
                                </span>
                                {selected ? (
                                  <Check
                                    className="text-primary size-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Plus
                                    className="text-primary size-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="border-border overflow-hidden rounded-lg border">
                    <div className="bg-muted/30 border-border flex items-center justify-between border-b px-3 py-2">
                      <span className="text-xs font-semibold">Selected ingredients</span>
                      <span className="text-muted-foreground text-[11px]">
                        {form.ingredients.length} items
                      </span>
                    </div>
                    {form.ingredients.length === 0 ? (
                      <p className="text-muted-foreground px-3 py-8 text-center text-xs">
                        Add at least one public food.
                      </p>
                    ) : (
                      <div className="divide-border/70 divide-y">
                        {form.ingredients.map((ingredient, index) => (
                          <div
                            key={ingredient.foodId}
                            className="flex items-center gap-2 px-3 py-2"
                          >
                            <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              {index + 1}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-xs font-medium">
                              {ingredient.foodName}
                            </span>
                            <Input
                              type="number"
                              min="1"
                              step="any"
                              value={ingredient.weightGrams}
                              onChange={(event) =>
                                updateIngredientWeight(ingredient.foodId, event.target.value)
                              }
                              aria-label={`${ingredient.foodName} weight in grams`}
                              className="h-8 w-20 px-2 text-right text-xs"
                            />
                            <span className="text-muted-foreground text-[11px]">g</span>
                            <button
                              type="button"
                              onClick={() => removeIngredient(ingredient.foodId)}
                              aria-label={`Remove ${ingredient.foodName}`}
                              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive flex size-7 shrink-0 items-center justify-center rounded-md transition-colors"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="border-primary/20 bg-primary/5 rounded-lg border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-primary text-xs font-semibold">Live nutrition preview</p>
                      <span className="text-muted-foreground text-[11px]">
                        {form.basis === "servings" ? "per serving" : "per 100g"}
                      </span>
                    </div>
                    {nutrition ? (
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          ["Calories", nutrition.perServing.calories, "kcal"],
                          ["Protein", nutrition.perServing.protein, "g"],
                          ["Carbs", nutrition.perServing.carbs, "g"],
                          ["Fat", nutrition.perServing.fat, "g"],
                        ].map(([label, value, unit]) => (
                          <div key={label} className="bg-card rounded-md border px-2 py-1.5">
                            <p className="text-muted-foreground text-[9px] uppercase">{label}</p>
                            <p className="text-foreground text-xs font-bold tabular-nums">
                              {formatNumber(Number(value), 0)} {unit}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-xs">
                        Lengkapi ingredient dan basis untuk melihat estimasi nutrisi.
                      </p>
                    )}
                  </section>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="border-destructive/25 bg-destructive/10 text-destructive mx-4 mb-3 rounded-lg border px-3 py-2 text-xs sm:mx-5"
                >
                  {error}
                </p>
              )}
            </form>
          </div>

          <div className="bg-card border-border flex shrink-0 items-center justify-end gap-1.5 border-t px-4 py-2 sm:px-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="h-7 px-2.5 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-recipe-form"
              disabled={saving}
              className="h-7 gap-1.5 px-3 text-xs"
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              {saving ? "Saving..." : recipe ? "Save changes" : "Add recipe"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
