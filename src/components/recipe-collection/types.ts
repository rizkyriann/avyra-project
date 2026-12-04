export interface PublicRecipeListItem {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  totalServings: number | null;
  cookedWeightGrams: number | null;
  caloriesPerServe: number;
  proteinPerServe: number;
  carbsPerServe: number;
  fatPerServe: number;
  ingredientCount: number;
}

export interface PublicRecipeDetail extends Omit<PublicRecipeListItem, "ingredientCount"> {
  sourceSiteName: string | null;
  sourceUrl: string | null;
  fiberPerServe: number;
  sugarPerServe: number;
  sodiumPerServe: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sugarPer100g: number;
  sodiumPer100g: number;
  ingredients: {
    foodId: string | null;
    foodName: string | null;
    weightGrams: number | null;
    sourceText: string | null;
    normalizedName: string | null;
    quantityText: string | null;
  }[];
}

export interface RecipeCollectionPagination {
  cursor: string | null;
  hasMore: boolean;
}
