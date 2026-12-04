export interface Recipe {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  caloriesPerServe: number;
  proteinPerServe: number;
  carbsPerServe: number;
  fatPerServe: number;
  totalServings: number | null;
  cookedWeightGrams: number | null;
  createdAt: Date;
}

export interface RecipeIngredient {
  foodId: string | null;
  foodName: string | null;
  weightGrams: number | null;
  sourceText: string | null;
  normalizedName: string | null;
  quantityText: string | null;
}

export interface RecipeDetail extends Recipe {
  sourceSiteName: string | null;
  sourceUrl: string | null;
  ingredients: RecipeIngredient[];
}
