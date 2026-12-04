"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button3D } from "react-3d-button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ChefHat,
  Loader2,
  Minus,
  Plus,
  Search,
  Salad,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { toast } from "sonner";
import { z } from "zod";
import { cn } from "@/lib/utils";
import type { Recipe } from "./types";

const recipeFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().optional(),
});

type RecipeFormValues = z.infer<typeof recipeFormSchema>;

interface Ingredient {
  foodId: string;
  foodName: string;
  weightGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

interface FoodResult {
  id: string;
  type: "FOOD" | "RECIPE";
  name: string;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category?: { name: string } | null;
}

interface RecipeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipe: Recipe | null;
  profileId: string;
  onRecipeUpdated: (recipe: Recipe) => void;
}

const macroMeta = [
  { key: "calories", label: "Kalori", unit: "", valueClass: "text-amber-500" },
  { key: "protein", label: "Protein", unit: "g", valueClass: "text-primary" },
  { key: "carbs", label: "Karbo", unit: "g", valueClass: "text-info" },
  { key: "fat", label: "Lemak", unit: "g", valueClass: "text-warning" },
] as const;

const inputClass =
  "border-border bg-background text-foreground placeholder:text-muted-foreground/60 min-h-11 w-full rounded-lg border px-4 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50";

const stepButtonClass =
  "flex size-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:border-primary/40 hover:text-primary active:scale-90 disabled:cursor-not-allowed disabled:opacity-40";

export default function RecipeFormDialog({
  open,
  onOpenChange,
  recipe,
  profileId,
  onRecipeUpdated,
}: RecipeFormDialogProps) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [foods, setFoods] = useState<FoodResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);

  const [selectedPhoto, setSelectedPhoto] = useState(recipe?.photoUrl || "/food1.jpg");
  const [totalServings, setTotalServings] = useState(1);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: {
      name: recipe?.name || "",
      description: recipe?.description || "",
    },
  });

  useEffect(() => {
    if (!searchQuery.trim()) return;

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await fetch(
          `/api/v1/foods?search=${encodeURIComponent(searchQuery)}&profileId=${profileId}&limit=10`,
        );
        if (!res.ok) throw new Error("Failed to search foods");
        const data = await res.json();
        setFoods((data || []).filter((food: FoodResult) => food.type === "FOOD"));
      } catch (error) {
        console.error("Failed to search foods:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, profileId]);

  const handleAddIngredient = (food: FoodResult) => {
    if (food.type !== "FOOD") {
      toast.error("Only foods can be added as recipe ingredients");
      return;
    }

    const exists = ingredients.some((i) => i.foodId === food.id);
    if (exists) {
      toast.error("This ingredient already added");
      return;
    }

    setIngredients([
      ...ingredients,
      {
        foodId: food.id,
        foodName: food.name,
        weightGrams: food.servingWeight,
        caloriesPer100g: food.calories || 0,
        proteinPer100g: food.protein || 0,
        carbsPer100g: food.carbs || 0,
        fatPer100g: food.fat || 0,
      },
    ]);
    setSearchQuery("");
    setFoods([]);
  };

  const handleUpdateIngredientWeight = (index: number, weight: number) => {
    const updated = [...ingredients];
    updated[index].weightGrams = weight;
    setIngredients(updated);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const calculateTotalNutrition = () => {
    return ingredients.reduce(
      (sum, ing) => ({
        calories: sum.calories + (ing.caloriesPer100g * ing.weightGrams) / 100,
        protein: sum.protein + (ing.proteinPer100g * ing.weightGrams) / 100,
        carbs: sum.carbs + (ing.carbsPer100g * ing.weightGrams) / 100,
        fat: sum.fat + (ing.fatPer100g * ing.weightGrams) / 100,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  };

  const totalNutrition = calculateTotalNutrition();

  // Estimasi nutrisi PER PORSI = total gizi bahan / jumlah porsi yang diinput user
  const perServingNutrition = {
    calories: totalNutrition.calories / totalServings,
    protein: totalNutrition.protein / totalServings,
    carbs: totalNutrition.carbs / totalServings,
    fat: totalNutrition.fat / totalServings,
  };

  const onSubmit = async (data: RecipeFormValues) => {
    if (ingredients.length === 0) {
      toast.error("Add at least 1 ingredient");
      return;
    }

    try {
      setIsSaving(true);

      const photoUrl = selectedPhoto;

      const method = recipe ? "PATCH" : "POST";
      const endpoint = recipe ? `/api/v1/recipes/${recipe.id}` : "/api/v1/recipes";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          description: data.description || null,
          photoUrl,
          ingredients: ingredients.map((i) => ({
            foodId: i.foodId,
            weightGrams: i.weightGrams,
          })),
          totalServings: totalServings,
          cookedWeightGrams: null,
        }),
      });

      if (!res.ok) throw new Error("Failed to save recipe");

      const savedRecipe = await res.json();
      onRecipeUpdated(savedRecipe);
      onOpenChange(false);
      reset();
      setIngredients([]);
      toast.success("Recipe saved successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* FIX: fixed height (not max-h based on content) so overflow-y-auto
          children below actually get a bounded box to scroll inside, and a
          real scrollbar shows up instead of the dialog silently clipping. */}
      <DialogContent className="border-muted ring-muted/50 bg-card text-foreground flex h-[85vh] max-w-4xl flex-col gap-0 overflow-hidden rounded-xl border-2 p-0 shadow-lg ring-2 max-sm:h-[calc(100dvh-1rem)] max-sm:max-h-[calc(100dvh-1rem)] max-sm:w-[calc(100vw-1rem)] [&>button:last-child]:hidden">
        {/* ===== HEADER ===== */}
        <div className="border-border bg-card relative flex shrink-0 items-center justify-between gap-1 overflow-hidden border-b px-4 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="bg-primary/10 ring-primary/10 flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset">
              <ChefHat className="text-primary size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-foreground truncate text-base leading-tight font-semibold">
                {recipe ? "Edit Resep" : "Buat Resep Baru"}
              </h1>
              <p className="text-muted-foreground truncate text-xs">
                Susun bahan dan hitung nutrisi per porsi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            aria-label="Tutup dialog"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* ===== BODY ===== */}
        <div className="bg-muted/20 min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
          <div className="grid min-h-full grid-cols-1 gap-2 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            {/* Recipe details */}
            <div className="min-w-0 space-y-2">
              {/* Detail */}
              <section className="border-border bg-card overflow-hidden rounded-xl border shadow-[inset_0_1px_0_var(--secondary)]">
                <div className="px-3 pt-2.5">
                  <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Detail Resep
                  </h2>
                </div>
                <div className="space-y-2.5 p-2.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="recipe-name"
                      className="text-muted-foreground ml-1 block text-[11px] font-bold tracking-wide uppercase"
                    >
                      Nama Resep
                    </label>
                    <input
                      id="recipe-name"
                      type="text"
                      placeholder="Contoh: Ayam Bakar Madu Spesial"
                      aria-invalid={Boolean(errors.name)}
                      {...register("name")}
                      disabled={isSaving}
                      className={cn(
                        inputClass,
                        errors.name && "border-danger/50 focus:border-danger focus:ring-danger/20",
                      )}
                    />
                    {errors.name && (
                      <p role="alert" className="text-danger ml-1 text-xs font-medium">
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="recipe-description"
                      className="text-muted-foreground ml-1 block text-[11px] font-bold tracking-wide uppercase"
                    >
                      Deskripsi
                    </label>
                    <textarea
                      id="recipe-description"
                      placeholder="Ceritakan sedikit tentang resep ini..."
                      {...register("description")}
                      disabled={isSaving}
                      rows={3}
                      className="border-border bg-background text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:ring-primary/25 min-h-20 w-full resize-none rounded-lg border px-4 py-2.5 text-sm transition-all outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>
              </section>

              {/* Photo */}
              <section className="border-border bg-card overflow-hidden rounded-xl border shadow-[inset_0_1px_0_var(--secondary)]">
                <div className="px-3 pt-2.5">
                  <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Foto Masakan
                  </h2>
                </div>
                <div className="p-2.5">
                  <Carousel className="w-full overflow-hidden">
                    <CarouselContent className="-ml-1">
                      {[1, 2, 3, 4].map((num) => {
                        const isSelected = selectedPhoto === `/food${num}.jpg`;
                        return (
                          <CarouselItem key={num} className="basis-1/3 pl-2 lg:basis-1/4">
                            <button
                              type="button"
                              onClick={() => setSelectedPhoto(`/food${num}.jpg`)}
                              aria-pressed={isSelected}
                              aria-label={`Pilih foto makanan ${num}`}
                              className={cn(
                                "group relative mt-0.5 aspect-square w-full cursor-pointer overflow-hidden rounded-xl border-2 transition-all",
                                isSelected
                                  ? "border-primary ring-primary/30 scale-[1.02] shadow-md ring-2"
                                  : "border-border hover:border-primary/50 hover:scale-[1.02]",
                              )}
                            >
                              <Image
                                src={`/food${num}.jpg`}
                                alt={`Food ${num}`}
                                fill
                                sizes="(min-width: 1024px) 180px, 30vw"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              {isSelected && (
                                <span className="bg-primary text-primary-foreground absolute top-1 right-1 flex size-5 items-center justify-center rounded-full shadow-md">
                                  <Check className="size-3" aria-hidden="true" />
                                </span>
                              )}
                              <span
                                className={cn(
                                  "absolute inset-x-0 bottom-0 h-1 transition-colors",
                                  isSelected ? "bg-primary" : "bg-transparent",
                                )}
                              />
                            </button>
                          </CarouselItem>
                        );
                      })}
                    </CarouselContent>
                    <CarouselPrevious className="border-border bg-card text-foreground hover:bg-muted -left-4 hidden lg:flex" />
                    <CarouselNext className="border-border bg-card text-foreground hover:bg-muted -right-4 hidden lg:flex" />
                  </Carousel>
                </div>
              </section>

              {/* Servings */}
              <div className="border-border bg-card flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 shadow-sm">
                <span className="text-muted-foreground text-[11px] font-bold tracking-wide uppercase">
                  Total Porsi
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTotalServings((prev) => Math.max(1, prev - 1))}
                    disabled={isSaving || totalServings <= 1}
                    aria-label="Kurangi porsi"
                    className={stepButtonClass}
                  >
                    <Minus className="size-3" aria-hidden="true" />
                  </button>
                  <span className="border-border bg-card text-foreground flex h-7 min-w-9 items-center justify-center rounded-md border px-1.5 font-mono text-sm font-bold">
                    {totalServings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTotalServings((prev) => prev + 1)}
                    disabled={isSaving}
                    aria-label="Tambah porsi"
                    className={stepButtonClass}
                  >
                    <Plus className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="border-border bg-card flex min-h-0 flex-col rounded-xl border shadow-[inset_0_1px_0_var(--secondary)]">
              <div className="flex min-h-0 flex-1 flex-col p-2.5 sm:p-3">
                <div className="mb-2 flex shrink-0 items-center justify-between">
                  <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    Bahan Makanan
                  </h2>
                  <span className="border-primary/25 bg-primary/10 text-primary rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums">
                    {ingredients.length} Item
                  </span>
                </div>

                <div className="mb-2 shrink-0 space-y-1">
                  <label
                    htmlFor="recipe-ingredient-search"
                    className="text-muted-foreground text-xs font-semibold tracking-wide uppercase"
                  >
                    Cari bahan makanan
                  </label>
                  <div className="relative">
                    <Search
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 z-10 size-3 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <Input
                      id="recipe-ingredient-search"
                      type="text"
                      placeholder="Coba ayam, bayam, nasi..."
                      value={searchQuery}
                      onChange={(e) => {
                        const value = e.target.value;
                        setSearchQuery(value);
                        if (!value.trim()) setFoods([]);
                      }}
                      disabled={isSaving}
                      autoFocus
                      className="border-input bg-muted/30 placeholder:text-muted-foreground/60 h-11 rounded-lg pr-3 pl-10 text-sm focus-visible:ring-1"
                    />
                  </div>
                </div>

                {isSearching && (
                  <div
                    role="status"
                    className="border-border text-muted-foreground mb-2 flex items-center justify-center gap-2 rounded-lg border border-dashed py-5 text-sm"
                  >
                    <Loader2 className="text-primary size-4 animate-spin" aria-hidden="true" />
                    Mencari bahan...
                  </div>
                )}

                {!isSearching && foods.length === 0 && ingredients.length === 0 && (
                  <div className="border-border bg-muted/20 mb-2 flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-5 text-center">
                    <Salad className="text-primary/70 size-6" aria-hidden="true" />
                    <p className="text-foreground text-sm font-medium">Mulai mencari bahan</p>
                    <p className="text-muted-foreground text-xs">
                      Ketik nama bahan untuk menambahkannya
                    </p>
                  </div>
                )}

                {!isSearching && foods.length > 0 && (
                  <div className="mb-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {foods.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => handleAddIngredient(food)}
                        className="border-border bg-card hover:border-primary/50 hover:bg-muted/50 flex h-9 min-w-0 items-center gap-1.5 rounded-md border px-2.5 text-left transition-all duration-200 max-sm:h-11"
                      >
                        <span className="text-foreground truncate text-xs font-medium">
                          {food.name}
                        </span>
                        <span className="text-muted-foreground ml-auto shrink-0 text-[11px] font-semibold tabular-nums">
                          {Math.round(food.calories)} kcal
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Ingredient list */}
                <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 max-sm:overflow-visible">
                  {ingredients.map((ing, idx) => (
                    <div
                      key={idx}
                      className="group border-border bg-card hover:border-primary/30 flex items-center gap-2 rounded-xl border p-2 shadow-sm transition-all hover:shadow-md"
                    >
                      <span className="border-border bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[10px] font-bold tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-foreground truncate text-sm font-semibold">
                          {ing.foodName}
                        </p>
                        <p className="text-muted-foreground text-[10px] tabular-nums">
                          {Math.round((ing.caloriesPer100g * ing.weightGrams) / 100)} kcal
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateIngredientWeight(idx, Math.max(1, ing.weightGrams - 50))
                          }
                          aria-label={`Kurangi ${ing.foodName}`}
                          className="border-border hover:border-primary/40 hover:text-primary text-muted-foreground bg-background flex size-7 items-center justify-center rounded-lg border text-sm font-bold transition-all active:scale-90"
                        >
                          −
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={ing.weightGrams}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, "");
                            handleUpdateIngredientWeight(idx, val ? parseInt(val, 10) : 0);
                          }}
                          aria-label={`Berat ${ing.foodName} dalam gram`}
                          className="border-border bg-background text-foreground focus:border-primary focus:ring-primary/30 w-13 [appearance:textfield] rounded-lg border px-1 py-0 text-center font-mono text-sm transition-all outline-none focus:ring-1 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          min="1"
                        />
                        <span className="text-muted-foreground text-[10px] font-semibold">g</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateIngredientWeight(idx, ing.weightGrams + 50)}
                          aria-label={`Tambah ${ing.foodName}`}
                          className="border-border hover:border-primary/40 hover:text-primary text-muted-foreground bg-background flex size-7 items-center justify-center rounded-lg border text-sm font-bold transition-all active:scale-90"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(idx)}
                          aria-label={`Hapus ${ing.foodName}`}
                          className="text-danger/60 hover:bg-danger/10 hover:text-danger ml-0.5 cursor-pointer rounded-lg p-1.5 opacity-60 transition-all group-hover:opacity-100 hover:opacity-100"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {ingredients.length > 0 && !showNutrition && (
                <div className="shrink-0 p-2.5 pt-0 sm:px-3">
                  <button
                    type="button"
                    onClick={() => setShowNutrition(true)}
                    className="border-border text-primary hover:bg-primary/5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors"
                  >
                    <TrendingUp className="size-3.5" aria-hidden="true" />
                    Hitung Nutrisi
                  </button>
                </div>
              )}
              {ingredients.length > 0 && showNutrition && (
                <div className="shrink-0 p-2.5 pt-0 sm:px-3">
                  <div className="border-border/70 bg-card rounded-lg border p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
                      <span className="text-muted-foreground text-[10px] font-bold tracking-wide uppercase">
                        Estimasi Nutrisi per Porsi
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNutrition(false)}
                        aria-label="Tutup panel nutrisi"
                        className="text-muted-foreground hover:bg-muted cursor-pointer rounded p-0.5 transition-colors"
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {macroMeta.map(({ key, label, unit, valueClass }) => (
                        <div
                          key={key}
                          className="border-border/70 rounded-md border px-1 py-1.5 text-center"
                        >
                          <p
                            className={cn(
                              "text-[13px] leading-none font-bold tabular-nums",
                              valueClass,
                            )}
                          >
                            {Math.round(perServingNutrition[key])}
                            {unit && <span className="ml-0.5 text-[9px] font-medium">{unit}</span>}
                          </p>
                          <p className="text-muted-foreground mt-0.5 text-[8px] font-semibold tracking-wide uppercase">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== FOOTER ===== */}
        <footer className="border-border/70 bg-card z-10 flex shrink-0 items-center justify-end gap-2 border-t px-3 py-2.5 sm:px-4">
          <Button3D
            type="secondary"
            size="md"
            rounded="lg"
            onPress={() => onOpenChange(false)}
            disabled={isSaving}
            className="nutrilog-3d-button min-w-24"
          >
            Batal
          </Button3D>
          <Button3D
            type="success"
            size="md"
            rounded="lg"
            onPress={() => handleSubmit(onSubmit)()}
            disabled={isSaving}
            before={
              isSaving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )
            }
            className="nutrilog-3d-button min-w-36"
          >
            {isSaving ? "Menyimpan..." : "Simpan Resep"}
          </Button3D>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
