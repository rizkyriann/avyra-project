"use client";

import { useState, useEffect, useMemo, useCallback, type FormEvent } from "react";
import {
  ArrowLeft,
  X,
  Search,
  Plus,
  ChevronRight,
  Trash2,
  Coffee,
  Utensils,
  Moon,
  Cookie,
  Salad,
  SearchX,
  Sparkles,
  ChevronLeft,
  Tag,
  BarChart3,
  FileText,
} from "lucide-react";
import { Button3D } from "react-3d-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getAppDateOnly, getAppHour } from "@/lib/utils/date";
import type { QuickAddMode } from "./meal-logging-provider";
import { toast } from "sonner";

const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
const MEAL_LABELS = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};
const MEAL_ICONS = {
  BREAKFAST: Coffee,
  LUNCH: Utensils,
  DINNER: Moon,
  SNACK: Cookie,
};

type QuantityMode = "serving" | "gram";

interface Food {
  id: string;
  type: "FOOD" | "RECIPE";
  name: string;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  category?: { id: string; name: string } | null;
  isCustom?: boolean;
}

interface FoodCategory {
  id: string;
  name: string;
}

interface CustomFoodFormState {
  name: string;
  categoryId: string;
  servingType: string;
  servingWeight: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  sodium: string;
  description: string;
}

const EMPTY_CUSTOM_FOOD_FORM: CustomFoodFormState = {
  name: "",
  categoryId: "",
  servingType: "gram",
  servingWeight: "100",
  calories: "",
  protein: "",
  carbs: "",
  fat: "",
  fiber: "0",
  sugar: "0",
  sodium: "0",
  description: "",
};

interface SelectedItem {
  food: Food;
  quantity: number;
  unit: string;
  quantityGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface QuickAddMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  selectedDate?: string;
  selectedMealType?: (typeof MEAL_TYPES)[number];
  view: QuickAddMode;
  onViewChange: (view: QuickAddMode) => void;
  onMealAdded: () => void;
}

function getMealTypeFromTime(): (typeof MEAL_TYPES)[number] {
  const hour = getAppHour();
  if (hour >= 11 && hour < 15) return "LUNCH";
  if (hour >= 15 && hour < 21) return "DINNER";
  if (hour >= 21 || hour < 5) return "SNACK";
  return "BREAKFAST";
}

export default function QuickAddMealDialog({
  open,
  onOpenChange,
  profileId,
  selectedDate,
  selectedMealType: initialMealType,
  view,
  onViewChange,
  onMealAdded,
}: QuickAddMealDialogProps) {
  const [mealType, setMealType] = useState<(typeof MEAL_TYPES)[number]>(
    () => initialMealType || getMealTypeFromTime(),
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [quantityMode, setQuantityMode] = useState<QuantityMode>("serving");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [showFoodDetail, setShowFoodDetail] = useState(false);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isCreatingCustomFood, setIsCreatingCustomFood] = useState(false);
  const [customFoodError, setCustomFoodError] = useState<string | null>(null);
  const [customFoodForm, setCustomFoodForm] = useState<CustomFoodFormState>(EMPTY_CUSTOM_FOOD_FORM);
  // Close the dialog without clearing the draft, so nothing the user has
  // added is lost before they actually save.
  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  // Clear the draft after a successful save.
  const handleReset = useCallback(() => {
    setSearchQuery("");
    setFoods([]);
    setSelectedFood(null);
    setShowFoodDetail(false);
    onViewChange("search");
    setCustomFoodError(null);
    setCustomFoodForm(EMPTY_CUSTOM_FOOD_FORM);
    setSelectedItems([]);
    setQuantity(1);
    setQuantityMode("serving");
  }, [onViewChange]);

  const fetchFoods = useCallback(async () => {
    if (!searchQuery.trim()) {
      setFoods([]);
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(
        `/api/v1/foods?search=${encodeURIComponent(searchQuery)}&profileId=${profileId}`,
      );
      if (!res.ok) throw new Error("Failed to fetch foods");
      const data = await res.json();
      setFoods(data || []);
    } catch (error) {
      console.error("Failed to fetch foods:", error);
      toast.error("Failed to load foods");
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, profileId]);

  const fetchCategories = useCallback(async () => {
    if (categories.length > 0) return;

    try {
      setIsLoadingCategories(true);
      const res = await fetch("/api/v1/categories");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error?.message ?? "Failed to load categories");
      }
      if (!Array.isArray(data)) throw new Error("Failed to load categories");

      setCategories(data);
      setCustomFoodForm((current) => ({
        ...current,
        categoryId: current.categoryId || data[0]?.id || "",
      }));
    } catch (error) {
      setCustomFoodError(error instanceof Error ? error.message : "Failed to load categories");
    } finally {
      setIsLoadingCategories(false);
    }
  }, [categories.length]);

  const handleOpenMethodChoice = useCallback(() => {
    setShowFoodDetail(false);
    setSelectedFood(null);
    setSearchQuery("");
    setFoods([]);
    setCustomFoodError(null);
    onViewChange("choice");
  }, [onViewChange]);

  const handleCreateCustomFood = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCustomFoodError(null);
    setIsCreatingCustomFood(true);

    try {
      const res = await fetch("/api/v1/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customFoodForm.name,
          categoryId: customFoodForm.categoryId,
          servingType: customFoodForm.servingType,
          servingWeight: Number(customFoodForm.servingWeight),
          calories: Number(customFoodForm.calories),
          protein: Number(customFoodForm.protein),
          carbs: Number(customFoodForm.carbs),
          fat: Number(customFoodForm.fat),
          fiber: Number(customFoodForm.fiber),
          sugar: Number(customFoodForm.sugar),
          sodium: Number(customFoodForm.sodium),
          description: customFoodForm.description.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error?.message ?? "Failed to create custom food");
      }

      const createdFood: Food = {
        ...data,
        type: "FOOD",
        isCustom: true,
      };
      setSelectedItems((prev) => [
        ...prev,
        {
          food: createdFood,
          quantity: 1,
          unit: "serve",
          quantityGrams: createdFood.servingWeight,
          calories: createdFood.calories,
          protein: createdFood.protein,
          carbs: createdFood.carbs,
          fat: createdFood.fat,
        },
      ]);
      setCustomFoodForm(EMPTY_CUSTOM_FOOD_FORM);
      onViewChange("search");
      setSelectedFood(null);
      setShowFoodDetail(false);
      setQuantity(1);
      setQuantityMode("serving");
      setSearchQuery("");
      setFoods([]);
      toast.success("Custom food created and selected");
    } catch (error) {
      setCustomFoodError(error instanceof Error ? error.message : "Failed to create custom food");
    } finally {
      setIsCreatingCustomFood(false);
    }
  };

  const updateCustomFoodField = (field: keyof CustomFoodFormState, value: string) => {
    setCustomFoodForm((current) => ({ ...current, [field]: value }));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFoods();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, fetchFoods]);

  useEffect(() => {
    if (!open || view !== "custom") return;

    const timer = setTimeout(() => {
      void fetchCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, [open, view, fetchCategories]);

  const calculatedNutrition = useMemo(() => {
    if (!selectedFood) return null;

    const quantityGrams =
      quantityMode === "serving" ? quantity * selectedFood.servingWeight : quantity;
    const multiplier = quantityGrams / selectedFood.servingWeight;

    return {
      calories: selectedFood.calories * multiplier,
      protein: selectedFood.protein * multiplier,
      carbs: selectedFood.carbs * multiplier,
      fat: selectedFood.fat * multiplier,
      fiber: selectedFood.fiber * multiplier,
    };
  }, [selectedFood, quantity, quantityMode]);

  const quantityGrams = selectedFood
    ? quantityMode === "serving"
      ? quantity * selectedFood.servingWeight
      : quantity
    : 0;

  const quantityStep = quantityMode === "serving" ? 0.5 : 5;

  const roundQuantity = (value: number) => Math.round(value * 100) / 100;

  const handleQuantityModeChange = (nextMode: QuantityMode) => {
    if (!selectedFood || nextMode === quantityMode) return;

    const grams = quantityMode === "serving" ? quantity * selectedFood.servingWeight : quantity;
    const nextQuantity = nextMode === "serving" ? grams / selectedFood.servingWeight : grams;

    setQuantity(roundQuantity(nextQuantity));
    setQuantityMode(nextMode);
  };

  const handleQuantityInputChange = (value: string) => {
    const normalized = value.replace(/^0+(?=\d)/, "");
    setQuantity(normalized === "" ? 0 : Number(normalized));
  };

  const handleSelectFood = (food: Food) => {
    setSelectedFood(food);
    setShowFoodDetail(true);
    setQuantity(1);
    setQuantityMode("serving");
  };

  const handleAddItem = () => {
    if (!selectedFood || !calculatedNutrition || quantityGrams <= 0) return;

    const newItem: SelectedItem = {
      food: selectedFood,
      quantity,
      unit: quantityMode === "serving" ? "serve" : "g",
      quantityGrams,
      calories: calculatedNutrition.calories,
      protein: calculatedNutrition.protein,
      carbs: calculatedNutrition.carbs,
      fat: calculatedNutrition.fat,
    };

    setSelectedItems((prev) => [...prev, newItem]);
    setSelectedFood(null);
    setShowFoodDetail(false);
    setSearchQuery("");
    setFoods([]);
    setQuantity(1);
    setQuantityMode("serving");
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveAll = async () => {
    const currentItem: SelectedItem | null =
      selectedFood && calculatedNutrition && quantityGrams > 0
        ? {
            food: selectedFood,
            quantity,
            unit: quantityMode === "serving" ? "serve" : "g",
            quantityGrams,
            calories: calculatedNutrition.calories,
            protein: calculatedNutrition.protein,
            carbs: calculatedNutrition.carbs,
            fat: calculatedNutrition.fat,
          }
        : null;
    const itemsToSave = currentItem ? [...selectedItems, currentItem] : selectedItems;

    if (itemsToSave.length === 0) return;

    setIsSaving(true);

    try {
      for (const item of itemsToSave) {
        const sourceId =
          item.food.type === "RECIPE" ? { recipeId: item.food.id } : { foodId: item.food.id };

        const res = await fetch("/api/v1/meal-logs/item", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profileId,
            date: selectedDate ?? getAppDateOnly(),
            mealType,
            quantityGrams: item.quantityGrams,
            ...sourceId,
          }),
        });

        if (!res.ok) throw new Error("Failed to add meal");
      }

      toast.success(`${itemsToSave.length} item(s) added successfully`);
      onMealAdded();
      handleReset();
      handleClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add meal");
    } finally {
      setIsSaving(false);
    }
  };

  const hasCurrentSelection = Boolean(selectedFood && calculatedNutrition && quantityGrams > 0);
  const hasSelection = selectedItems.length > 0 || hasCurrentSelection;
  const totalCalories =
    selectedItems.reduce((sum, item) => sum + item.calories, 0) +
    (hasCurrentSelection ? (calculatedNutrition?.calories ?? 0) : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "border-muted ring-muted/50 max-h-[90vh] gap-1 overflow-hidden rounded-xl border-2 p-0 shadow-lg ring-2 max-sm:max-h-[calc(100dvh-1rem)] max-sm:w-[calc(100vw-1rem)] [&>button.absolute]:hidden",
          view === "custom" ? "max-w-2xl" : view === "choice" ? "max-w-lg" : "max-w-xl",
        )}
      >
        {/* Header */}
        <div className="border-border bg-card relative flex items-center justify-between gap-1 overflow-hidden border-b px-3 py-1.5 sm:px-4 sm:py-2">
          {view === "custom" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-16 w-32"
            >
              <div className="bg-primary/5 absolute -top-8 right-1 size-24 rounded-full" />
              <div className="border-primary/10 absolute top-3 right-16 size-12 rotate-12 rounded-xl border" />
            </div>
          )}
          <div className="relative flex min-w-0 items-center gap-2.5">
            {view !== "choice" && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Change add method"
                onClick={handleOpenMethodChoice}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Button>
            )}
            <div className="bg-primary/10 ring-primary/10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset">
              {view === "custom" ? (
                <Sparkles className="text-primary h-5 w-5" />
              ) : (
                <Utensils className="text-primary h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-foreground truncate text-base leading-tight font-semibold">
                {view === "custom" ? "Add Custom Food" : "Add Meal"}
              </h2>
              <p className="text-muted-foreground truncate text-xs">
                {view === "choice"
                  ? "Choose how to add food"
                  : view === "custom"
                    ? "Create a reusable food from its nutrition label"
                    : "Search a food and set its quantity"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Content */}
        <div
          className={cn(
            "max-h-[calc(90vh-136px)] overflow-y-auto px-3 sm:px-4",
            view === "custom" ? "py-3" : "space-y-4 py-1",
          )}
        >
          {view === "choice" ? (
            <div data-tour="meal-method-choice" className="space-y-2 py-2 sm:py-3">
              <div className="max-w-md">
                <p className="text-primary mb-0.5 text-[9px] font-bold tracking-[0.14em] uppercase">
                  Meal logging
                </p>
                <h3 className="text-foreground text-base font-bold tracking-tight">
                  How would you like to add food?
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  data-tour="meal-method-search"
                  onClick={() => onViewChange("search")}
                  aria-label="Search food and recipes from the database"
                  className="focus-visible:ring-ring/40 border-border bg-background hover:border-primary/50 hover:bg-primary/5 relative flex min-h-[124px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="border-border bg-muted text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-4">
                    <Search aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="text-foreground block text-sm leading-tight font-semibold">
                      Search food &amp; recipes
                    </span>
                    <span className="text-muted-foreground mt-1 block text-xs leading-tight">
                      From the database
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  data-tour="meal-method-custom"
                  onClick={() => onViewChange("custom")}
                  aria-label="Create a custom food from a package label"
                  className="focus-visible:ring-ring/40 border-border bg-background hover:border-primary/50 hover:bg-primary/5 relative flex min-h-[124px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="border-border bg-muted text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-4">
                    <Sparkles aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="text-foreground block text-sm leading-tight font-semibold">
                      Create custom food
                    </span>
                    <span className="text-muted-foreground mt-1 block text-xs leading-tight">
                      From a package label
                    </span>
                  </span>
                </button>
              </div>
            </div>
          ) : view === "custom" ? (
            <form onSubmit={handleCreateCustomFood} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-primary flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] uppercase">
                    <span className="bg-primary size-1.5 rounded-full" aria-hidden="true" />
                    Custom entry
                  </div>
                  <p className="text-muted-foreground mt-0.5 truncate text-xs">
                    Copy the values from the food label for one serving.
                  </p>
                </div>
                <Button3D
                  type="secondary"
                  size="xs"
                  rounded="md"
                  onPress={handleOpenMethodChoice}
                  before={<ChevronLeft className="size-3" aria-hidden="true" />}
                  className="nutrilog-3d-button shrink-0"
                >
                  Change method
                </Button3D>
              </div>

              {customFoodError && (
                <div
                  role="alert"
                  className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-3 py-2 text-xs"
                >
                  {customFoodError}
                </div>
              )}

              <section className="border-border bg-card overflow-hidden rounded-xl border shadow-[inset_0_1px_0_var(--secondary)]">
                <div className="bg-muted/35 border-border flex items-center gap-2 border-b px-3 py-2">
                  <span className="bg-card text-primary ring-border flex size-7 items-center justify-center rounded-lg ring-1">
                    <Tag className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-foreground text-sm font-semibold">Food identity</h3>
                    <p className="text-muted-foreground text-[11px] leading-tight">
                      Name, category, and serving reference
                    </p>
                  </div>
                </div>
                <div className="grid gap-x-3 gap-y-2 p-3 sm:grid-cols-2">
                  <div className="group/field min-w-0 space-y-1">
                    <label
                      htmlFor="custom-food-name"
                      className="text-muted-foreground group-focus-within/field:text-primary text-xs font-semibold transition-colors"
                    >
                      Food name
                    </label>
                    <Input
                      id="custom-food-name"
                      value={customFoodForm.name}
                      onChange={(event) => updateCustomFoodField("name", event.target.value)}
                      placeholder="e.g. Homemade granola"
                      maxLength={150}
                      required
                      compact
                      className="bg-background placeholder:text-muted-foreground/35 hover:border-primary/40 focus-visible:bg-card"
                    />
                  </div>

                  <div className="group/field min-w-0 space-y-1">
                    <label
                      htmlFor="custom-food-category"
                      className="text-muted-foreground group-focus-within/field:text-primary text-xs font-semibold transition-colors"
                    >
                      Category
                    </label>
                    <select
                      id="custom-food-category"
                      value={customFoodForm.categoryId}
                      onChange={(event) => updateCustomFoodField("categoryId", event.target.value)}
                      disabled={isLoadingCategories || categories.length === 0}
                      required
                      className="border-input bg-background text-foreground hover:border-primary/40 focus-visible:border-ring focus-visible:ring-ring/50 !h-7 w-full rounded-lg border px-2.5 text-xs transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60 max-sm:!h-8"
                    >
                      <option value="">
                        {isLoadingCategories ? "Loading categories..." : "Select a category"}
                      </option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="border-border col-span-full border-t" aria-hidden="true" />

                  <div className="group/field min-w-0 space-y-1">
                    <label
                      htmlFor="custom-food-serving-type"
                      className="text-muted-foreground group-focus-within/field:text-primary text-xs font-semibold transition-colors"
                    >
                      Serving type
                    </label>
                    <Input
                      id="custom-food-serving-type"
                      value={customFoodForm.servingType}
                      onChange={(event) => updateCustomFoodField("servingType", event.target.value)}
                      placeholder="gram, cup, piece"
                      maxLength={30}
                      required
                      compact
                      className="bg-background placeholder:text-muted-foreground/35 hover:border-primary/40 focus-visible:bg-card"
                    />
                  </div>

                  <div className="group/field min-w-0 space-y-1">
                    <label
                      htmlFor="custom-food-serving-weight"
                      className="text-muted-foreground group-focus-within/field:text-primary text-xs font-semibold transition-colors"
                    >
                      Serving weight
                    </label>
                    <div className="relative">
                      <Input
                        id="custom-food-serving-weight"
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        step="any"
                        value={customFoodForm.servingWeight}
                        onChange={(event) =>
                          updateCustomFoodField("servingWeight", event.target.value)
                        }
                        required
                        compact
                        className="bg-background hover:border-primary/40 focus-visible:bg-card pr-8 font-mono text-xs tabular-nums"
                      />
                      <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[10px] font-semibold">
                        g
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="border-border bg-card overflow-hidden rounded-xl border shadow-[inset_0_1px_0_var(--secondary)]">
                <div className="bg-muted/35 border-border flex items-center gap-2 border-b px-3 py-2">
                  <span className="bg-card text-primary ring-border flex size-7 items-center justify-center rounded-lg ring-1">
                    <BarChart3 className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-foreground text-sm font-semibold">Nutrition per serving</h3>
                    <p className="text-muted-foreground text-[11px] leading-tight">
                      Enter the amount shown on the nutrition label
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-12">
                  {(
                    [
                      ["calories", "Calories", "kcal"],
                      ["protein", "Protein", "g"],
                      ["carbs", "Carbs", "g"],
                      ["fat", "Fat", "g"],
                      ["fiber", "Fiber", "g"],
                      ["sugar", "Sugar", "g"],
                      ["sodium", "Sodium", "mg"],
                    ] as const
                  ).map(([field, label, unit], index) => (
                    <div
                      key={field}
                      className={cn(
                        "group/field min-w-0 space-y-1",
                        index < 4 ? "sm:col-span-3" : "sm:col-span-4",
                        index === 6 && "col-span-2",
                      )}
                    >
                      <label
                        htmlFor={`custom-food-${field}`}
                        className="text-muted-foreground group-focus-within/field:text-primary text-xs font-semibold transition-colors"
                      >
                        {label}
                      </label>
                      <div className="relative">
                        <Input
                          id={`custom-food-${field}`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={customFoodForm[field]}
                          onChange={(event) => updateCustomFoodField(field, event.target.value)}
                          compact
                          className="bg-background hover:border-primary/40 focus-visible:bg-card pr-10 font-mono text-xs tabular-nums"
                          required={!["fiber", "sugar", "sodium"].includes(field)}
                        />
                        <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[10px] font-semibold">
                          {unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="border-border bg-muted/20 rounded-lg border px-3 py-2">
                <label
                  htmlFor="custom-food-description"
                  className="text-muted-foreground mb-1 flex items-center gap-1.5 text-[11px] font-semibold"
                >
                  <FileText className="size-3" aria-hidden="true" />
                  Note <span className="font-normal">(optional)</span>
                </label>
                <textarea
                  id="custom-food-description"
                  value={customFoodForm.description}
                  onChange={(event) => updateCustomFoodField("description", event.target.value)}
                  maxLength={1000}
                  rows={1}
                  placeholder="Add a short note about this food"
                  className="border-input bg-background text-foreground placeholder:text-muted-foreground/60 hover:border-primary/40 focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full resize-none rounded-lg border px-2.5 py-1.5 text-xs transition-colors outline-none focus-visible:ring-3"
                />
              </div>

              <div className="border-border flex flex-col items-center border-t pt-2.5 text-center">
                <p className="text-muted-foreground mb-2 text-[11px]">
                  The food will be saved and added to your selected items.
                </p>
                <Button3D
                  type="success"
                  size="md"
                  rounded="lg"
                  disabled={isCreatingCustomFood || isLoadingCategories || categories.length === 0}
                  className="nutrilog-3d-button min-w-48"
                  before={<Sparkles className="size-4" aria-hidden="true" />}
                >
                  {isCreatingCustomFood ? "Creating..." : "Create and select food"}
                </Button3D>
              </div>
            </form>
          ) : (
            <>
              {/* Search */}
              <div className="space-y-1">
                <div>
                  <label
                    htmlFor="quick-add-search"
                    className="text-muted-foreground mt-0.5 text-xs font-semibold tracking-wide uppercase"
                  >
                    Search food
                  </label>
                </div>
                <div className="relative">
                  <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 h-3 w-3 -translate-y-1/2" />
                  <Input
                    data-tour="meal-search"
                    id="quick-add-search"
                    placeholder="Try oatmeal, nasi goreng..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="border-input bg-muted/30 placeholder:text-muted-foreground/60 h-11 rounded-lg pr-3 pl-10 text-sm focus-visible:ring-1"
                    autoFocus
                  />
                </div>
              </div>

              {/* Loading */}
              {isLoading && (
                <div
                  role="status"
                  className="border-border text-muted-foreground flex items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm"
                >
                  <span className="border-primary h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" />
                  Searching...
                </div>
              )}

              {/* Empty states */}
              {!isLoading && !showFoodDetail && searchQuery.trim() && foods.length === 0 && (
                <div className="border-border flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed py-8 text-center">
                  <SearchX className="text-muted-foreground h-6 w-6" />
                  <p className="text-foreground text-sm font-medium">No foods found</p>
                  <p className="text-muted-foreground text-xs">Try a different keyword</p>
                </div>
              )}

              {!isLoading && !showFoodDetail && !searchQuery.trim() && foods.length === 0 && (
                <div className="border-border bg-muted/20 flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed py-8 text-center">
                  <Salad className="text-primary/70 h-6 w-6" />
                  <p className="text-foreground text-sm font-medium">Start searching</p>
                  <p className="text-muted-foreground text-xs">
                    Type a food name to add it to your meal
                  </p>
                </div>
              )}

              {/* Food Grid */}
              {!isLoading && foods.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5">
                  {foods.map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => handleSelectFood(food)}
                      className={cn(
                        "flex h-9 min-w-0 items-center gap-1.5 rounded-md border px-2.5 text-left transition-all duration-200 max-sm:h-11",
                        selectedFood?.id === food.id
                          ? "border-primary bg-primary/10 shadow-sm"
                          : "border-border bg-card hover:border-primary/50 hover:bg-muted/50",
                      )}
                    >
                      <span className="text-foreground truncate text-xs font-medium">
                        {food.name}
                      </span>
                      <span className="text-muted-foreground ml-auto shrink-0 text-[11px] font-semibold tabular-nums">
                        {food.calories.toFixed(0)} kcal
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Food Detail Card */}
              {showFoodDetail && selectedFood && calculatedNutrition && (
                <div className="border-border bg-muted/20 space-y-4 rounded-xl border p-3.5">
                  {/* Selected food */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="bg-primary/15 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base font-bold uppercase">
                        {selectedFood.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <span className="bg-primary/15 text-primary mb-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                          Selected
                        </span>
                        <h3 className="text-foreground truncate text-sm font-semibold">
                          {selectedFood.name}
                        </h3>
                        <p className="text-muted-foreground text-xs tabular-nums">
                          {selectedFood.calories.toFixed(0)} kcal / {selectedFood.servingWeight}g
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setShowFoodDetail(false);
                        setSelectedFood(null);
                        setSearchQuery("");
                      }}
                      className="h-11 shrink-0 px-3 text-sm font-medium"
                    >
                      Change
                    </Button>
                  </div>

                  {/* Quantity */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Quantity
                      </span>
                      <span
                        className="text-primary text-right text-sm font-bold tabular-nums"
                        aria-live="polite"
                      >
                        {quantityGrams.toFixed(0)}g total
                      </span>
                    </div>
                    <div className="bg-muted/60 grid grid-cols-2 gap-1.5 rounded-lg p-1">
                      <button
                        type="button"
                        onClick={() => handleQuantityModeChange("serving")}
                        aria-pressed={quantityMode === "serving"}
                        className={cn(
                          "h-9 rounded-md text-xs font-semibold transition-colors",
                          quantityMode === "serving"
                            ? "bg-card text-primary shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Serve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuantityModeChange("gram")}
                        aria-pressed={quantityMode === "gram"}
                        className={cn(
                          "h-9 rounded-md text-xs font-semibold transition-colors",
                          quantityMode === "gram"
                            ? "bg-card text-primary shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Gram
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={quantityMode === "serving" ? 0.5 : 1}
                        step={quantityMode === "serving" ? 0.5 : 1}
                        value={quantity}
                        onChange={(event) => handleQuantityInputChange(event.target.value)}
                        onFocus={(event) => event.currentTarget.select()}
                        aria-label={quantityMode === "serving" ? "Serve quantity" : "Gram quantity"}
                        className="bg-card h-11 text-right text-base font-semibold tabular-nums"
                      />
                      <span className="text-muted-foreground w-20 shrink-0 text-xs font-medium">
                        {quantityMode === "serving" ? "serve" : "grams"}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(
                            Math.max(
                              quantityMode === "serving" ? 0.5 : 1,
                              quantity - quantityStep * 2,
                            ),
                          )
                        }
                        aria-label={`Decrease quantity by ${quantityStep * 2}`}
                        className="border-border bg-card text-foreground hover:border-primary hover:bg-primary/10 hover:text-primary hover:shadow-primary/10 h-11 rounded-lg border text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                      >
                        −{quantityStep * 2}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(
                            Math.max(quantityMode === "serving" ? 0.5 : 1, quantity - quantityStep),
                          )
                        }
                        aria-label={`Decrease quantity by ${quantityStep}`}
                        className="border-border bg-card text-foreground hover:border-primary hover:bg-primary/10 hover:text-primary hover:shadow-primary/10 h-11 rounded-lg border text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                      >
                        −{quantityStep}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + quantityStep)}
                        aria-label={`Increase quantity by ${quantityStep}`}
                        className="border-border bg-card text-foreground hover:border-primary hover:bg-primary/10 hover:text-primary hover:shadow-primary/10 h-11 rounded-lg border text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                      >
                        +{quantityStep}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + quantityStep * 2)}
                        aria-label={`Increase quantity by ${quantityStep * 2}`}
                        className="border-border bg-card text-foreground hover:border-primary hover:bg-primary/10 hover:text-primary hover:shadow-primary/10 h-11 rounded-lg border text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                      >
                        +{quantityStep * 2}
                      </button>
                    </div>
                  </div>

                  {/* Macro Bars */}
                  <div className="border-border/70 space-y-2.5 border-t pt-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Macros
                      </span>
                      <span
                        className="text-primary text-base font-bold tabular-nums"
                        aria-live="polite"
                      >
                        {calculatedNutrition.calories.toFixed(0)} kcal
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground w-10 text-[11px] font-medium">
                          Protein
                        </span>
                        <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                          <div
                            className="bg-chart-1 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, calculatedNutrition.protein * 2)}%` }}
                          />
                        </div>
                        <span className="text-foreground w-8 text-right text-[11px] font-semibold tabular-nums">
                          {calculatedNutrition.protein.toFixed(0)}g
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground w-10 text-[11px] font-medium">
                          Carbs
                        </span>
                        <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                          <div
                            className="bg-chart-3 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, calculatedNutrition.carbs * 2)}%` }}
                          />
                        </div>
                        <span className="text-foreground w-8 text-right text-[11px] font-semibold tabular-nums">
                          {calculatedNutrition.carbs.toFixed(0)}g
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground w-10 text-[11px] font-medium">
                          Fat
                        </span>
                        <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                          <div
                            className="bg-chart-2 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, calculatedNutrition.fat * 5)}%` }}
                          />
                        </div>
                        <span className="text-foreground w-8 text-right text-[11px] font-semibold tabular-nums">
                          {calculatedNutrition.fat.toFixed(0)}g
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <Button3D
                      type="success"
                      size="md"
                      rounded="md"
                      onPress={handleAddItem}
                      before={<Plus className="size-4" aria-hidden="true" />}
                      className="nutrilog-3d-button min-w-48er"
                    >
                      Add to Meal
                    </Button3D>
                  </div>
                </div>
              )}
            </>
          )}

          {view !== "choice" && (
            <>
              {/* Selected Items */}
              {hasSelection && (
                <div className="border-border/70 space-y-2.5 border-t pt-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                      Selected · {selectedItems.length}
                    </span>
                    <span
                      className="text-primary text-sm font-bold tabular-nums"
                      aria-live="polite"
                    >
                      {totalCalories.toFixed(0)} kcal
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-1.5 gap-y-2">
                    {selectedItems.map((item, index) => (
                      <div
                        key={index}
                        className="border-border bg-card hover:bg-muted/40 relative flex h-[78px] flex-col justify-center rounded-lg border p-2 pr-7 transition-colors"
                      >
                        <p className="text-foreground truncate pr-1 text-xs leading-snug font-medium">
                          {item.food.name}
                        </p>
                        <p className="text-muted-foreground truncate text-[10px] leading-snug tabular-nums">
                          P {item.protein.toFixed(0)}g · C {item.carbs.toFixed(0)}g · F{" "}
                          {item.fat.toFixed(0)}g
                        </p>
                        <p className="text-primary text-xs leading-snug font-bold tabular-nums">
                          {item.calories.toFixed(0)} kcal{" "}
                          <span className="text-muted-foreground font-medium">
                            · {item.quantity} {item.unit}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          aria-label={`Remove ${item.food.name}`}
                          className="text-muted-foreground hover:text-destructive absolute top-1/2 right-1 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded transition-colors max-sm:size-11"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Meal Type */}
              <div data-tour="meal-type" className="border-border/70 space-y-1 border-t pt-2">
                <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                  Meal type
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {MEAL_TYPES.map((type) => {
                    const MealIcon = MEAL_ICONS[type];
                    const isActive = mealType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setMealType(type)}
                        aria-pressed={isActive}
                        className={cn(
                          "bg-card flex min-h-9 flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-1.5 transition-all duration-200 max-sm:min-h-11",
                          isActive
                            ? "border-primary bg-primary/10 text-primary shadow-sm"
                            : "border-border text-muted-foreground hover:border-primary/40 hover:bg-muted/50 hover:text-foreground",
                        )}
                      >
                        <MealIcon className="h-3.5 w-3.5" />
                        <span className="text-[10px] leading-tight font-semibold">
                          {MEAL_LABELS[type]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {view !== "custom" && (
                <div className="flex items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    className="h-11 px-4 text-sm font-medium"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={isSaving || !hasSelection}
                    data-tour="meal-save"
                    className="h-11 min-w-28 gap-1.5 px-4 text-sm font-semibold shadow-sm"
                  >
                    {isSaving
                      ? "Saving..."
                      : `Save (${selectedItems.length + (hasCurrentSelection ? 1 : 0)})`}
                    {!isSaving && <ChevronRight className="h-4 w-4" />}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
