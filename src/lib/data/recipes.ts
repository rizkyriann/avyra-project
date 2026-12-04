/**
 * Dummy recipe data for development and demo purposes.
 * This data follows the Recipe interface structure from components/recipes/page.tsx
 */

export interface DummyRecipe {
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

export const dummyRecipes: DummyRecipe[] = [
  {
    id: "clx1aaaa000001",
    name: "Grilled Chicken Breast with Quinoa",
    description: "Lean protein powerhouse with complete amino acids from quinoa. Perfect post-workout meal.",
    photoUrl: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=500&h=500&fit=crop",
    caloriesPerServe: 420,
    proteinPerServe: 45,
    carbsPerServe: 35,
    fatPerServe: 12,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-20"),
  },
  {
    id: "clx1aaaa000002",
    name: "Greek Salad with Feta",
    description: "Fresh Mediterranean salad loaded with vegetables, olives, and feta cheese.",
    photoUrl: "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=500&h=500&fit=crop",
    caloriesPerServe: 280,
    proteinPerServe: 12,
    carbsPerServe: 18,
    fatPerServe: 18,
    totalServings: 3,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-19"),
  },
  {
    id: "clx1aaaa000003",
    name: "Salmon Teriyaki Bowl",
    description: "Rich omega-3 salmon glazed with homemade teriyaki sauce, served over brown rice.",
    photoUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&h=500&fit=crop",
    caloriesPerServe: 520,
    proteinPerServe: 38,
    carbsPerServe: 48,
    fatPerServe: 22,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-18"),
  },
  {
    id: "clx1aaaa000004",
    name: "Protein Pancakes",
    description: "Fluffy pancakes made with whey protein powder, banana, and eggs. Great breakfast option.",
    photoUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&h=500&fit=crop",
    caloriesPerServe: 350,
    proteinPerServe: 28,
    carbsPerServe: 42,
    fatPerServe: 8,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-17"),
  },
  {
    id: "clx1aaaa000005",
    name: "Turkey Meatballs with Pasta",
    description: "Lean ground turkey meatballs in marinara sauce with whole wheat pasta.",
    photoUrl: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=500&h=500&fit=crop",
    caloriesPerServe: 450,
    proteinPerServe: 42,
    carbsPerServe: 52,
    fatPerServe: 10,
    totalServings: 3,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-16"),
  },
  {
    id: "clx1aaaa000006",
    name: "Vegetable Stir-Fry with Tofu",
    description: "Colorful mix of seasonal vegetables with silken tofu in ginger-garlic sauce.",
    photoUrl: "https://images.unsplash.com/photo-1609501676725-7186f017a4b8?w=500&h=500&fit=crop",
    caloriesPerServe: 280,
    proteinPerServe: 18,
    carbsPerServe: 32,
    fatPerServe: 10,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-15"),
  },
  {
    id: "clx1aaaa000007",
    name: "Oatmeal Power Bowl",
    description: "Steel-cut oats topped with berries, almonds, honey, and Greek yogurt.",
    photoUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&h=500&fit=crop",
    caloriesPerServe: 380,
    proteinPerServe: 16,
    carbsPerServe: 52,
    fatPerServe: 12,
    totalServings: 1,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-14"),
  },
  {
    id: "clx1aaaa000008",
    name: "Beef Tacos with Lettuce Wrap",
    description: "Lean ground beef with spices served in crisp lettuce wraps instead of tortillas.",
    photoUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&h=500&fit=crop",
    caloriesPerServe: 320,
    proteinPerServe: 35,
    carbsPerServe: 12,
    fatPerServe: 14,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-13"),
  },
  {
    id: "clx1aaaa000009",
    name: "Shrimp Scampi",
    description: "Succulent shrimp sautéed in garlic, white wine, and butter over zucchini noodles.",
    photoUrl: "https://images.unsplash.com/photo-1599599810694-45a6b6b5ce87?w=500&h=500&fit=crop",
    caloriesPerServe: 240,
    proteinPerServe: 32,
    carbsPerServe: 8,
    fatPerServe: 9,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-12"),
  },
  {
    id: "clx1aaaa000010",
    name: "Chickpea Buddha Bowl",
    description: "Roasted chickpeas with sweet potato, kale, tahini dressing, and pumpkin seeds.",
    photoUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&h=500&fit=crop",
    caloriesPerServe: 390,
    proteinPerServe: 15,
    carbsPerServe: 48,
    fatPerServe: 16,
    totalServings: 2,
    cookedWeightGrams: null,
    createdAt: new Date("2026-07-11"),
  },
];

/**
 * Get dummy recipes for development.
 * In production, this should be replaced with actual data from the database.
 */
export function getDummyRecipes(): DummyRecipe[] {
  return dummyRecipes.map((recipe) => ({
    ...recipe,
    createdAt: new Date(recipe.createdAt),
  }));
}

/**
 * Get a single dummy recipe by ID.
 */
export function getDummyRecipeById(id: string): DummyRecipe | undefined {
  return dummyRecipes.find((recipe) => recipe.id === id);
}

/**
 * Search dummy recipes by name or description.
 */
export function searchDummyRecipes(query: string): DummyRecipe[] {
  const lowerQuery = query.toLowerCase();
  return dummyRecipes.filter(
    (recipe) =>
      recipe.name.toLowerCase().includes(lowerQuery) ||
      recipe.description?.toLowerCase().includes(lowerQuery),
  );
}
