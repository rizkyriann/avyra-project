"use client";

import { useState, useMemo } from "react";
import { Plus, Utensils, Search } from "lucide-react";
import { Button3D } from "react-3d-button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import RecipeCard from "./recipe-card";
import RecipeViewDialog from "./recipe-view-dialog";
import RecipeFormDialog from "./recipe-form-dialog";
import RecipeDeleteDialog from "./recipe-delete-dialog";
import type { Recipe } from "./types";

interface RecipesPageProps {
  profileId: string;
  initialRecipes: Recipe[];
}

export default function RecipesPage({ profileId, initialRecipes }: RecipesPageProps) {
  const [recipes, setRecipes] = useState(initialRecipes);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [viewRecipeId, setViewRecipeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
    );
  }, [recipes, searchQuery]);

  const handleView = (recipe: Recipe) => {
    setViewRecipeId(recipe.id);
    setIsViewOpen(true);
  };

  const handleDelete = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setIsDeleteOpen(true);
  };

  const handleAddNew = () => {
    setSelectedRecipe(null);
    setIsFormOpen(true);
  };

  const handleRecipeUpdated = (updatedRecipe: Recipe) => {
    if (selectedRecipe?.id) {
      setRecipes(recipes.map((r) => (r.id === updatedRecipe.id ? updatedRecipe : r)));
    } else {
      setRecipes([updatedRecipe, ...recipes]);
    }
    setIsFormOpen(false);
    setSelectedRecipe(null);
    toast.success(selectedRecipe ? "Recipe updated" : "Recipe created");
  };

  const handleRecipeDeleted = (recipeId: string) => {
    setRecipes(recipes.filter((r) => r.id !== recipeId));
    setIsDeleteOpen(false);
    setSelectedRecipe(null);
    toast.success("Recipe deleted");
  };

  return (
    <div className="min-h-screen">
      {/* Main Content */}
      <div className="mx-auto w-full max-w-7xl grow px-4 py-3 sm:px-8 sm:py-4">
        {/* Header Section */}
        <header className="border-primary/20 bg-primary/5 relative mb-5 overflow-hidden rounded-2xl border px-4 py-2 sm:px-3 sm:py-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0">
                <p className="text-primary mb-0.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                  Your kitchen notebook
                </p>
                <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                  Recipe Library
                </h2>
                <p className="text-muted-foreground mt-0.5 text-sm leading-relaxed">
                  Explore and manage your recipes.
                </p>
                <span className="text-primary bg-background/70 border-primary/20 mt-2 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold">
                   {filteredRecipes.length} of {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
                 </span>
              </div>
            </div>
            <Button3D
              type="success"
              size="lg"
              rounded="lg"
              onPress={handleAddNew}
              before={<Plus className="size-4" aria-hidden="true" />}
              className="nutrilog-3d-button w-full min-w-[160px] sm:w-auto"
            >
              <span className="hidden sm:inline">Create New Recipe</span>
              <span className="sm:hidden">New Recipe</span>
            </Button3D>
          </div>
        </header>

        {/* Search Input */}
        {recipes.length > 0 && (
          <div className="mb-7 flex w-full sm:max-w-sm">
            <div className="relative min-w-0 flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipes..."
                aria-label="Search recipes by name or description"
                className="bg-background h-10 rounded-lg pl-8 shadow-sm"
              />
            </div>
          </div>
        )}

        {/* Recipes Grid */}
        {filteredRecipes.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
            {filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onView={handleView}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : recipes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="border-2 border-muted bg-card w-full max-w-2xl rounded-xl px-8 py-12 shadow-lg ring-2 ring-muted/50">
              {/* Empty State Illustration */}
              <div className="relative mb-8 flex justify-center">
                <div className="animate-float">
                  <div className="border-foreground/10 flex h-36 w-36 items-center justify-center rounded-full border-4 border-white bg-green-50 shadow-xl">
                    <Utensils className="text-primary h-12 w-12" />
                  </div>
                </div>
              </div>

              {/* Text Content */}
              <h2 className="text-foreground mb-2 text-2xl font-bold sm:text-3xl">
                No Recipes Yet
              </h2>
              <p className="text-muted-foreground mx-auto mb-4 max-w-md leading-relaxed">
                Your kitchen is waiting! Start building your cookbook with home-cooked meals.
              </p>

              {/* CTAs */}
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button3D
                  type="success"
                  size="lg"
                  rounded="lg"
                  onPress={handleAddNew}
                  before={<Plus className="size-5" aria-hidden="true" />}
                  className="nutrilog-3d-button w-full sm:w-auto"
                >
                  <span>Create New Recipe</span>
                </Button3D>
              </div>
              <p className="text-muted-foreground mx-auto mt-3 max-w-xs text-xs leading-relaxed">
                Start building your family recipe collection today, or discover inspiration from our
                community.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="border-2 border-muted bg-card w-full max-w-2xl rounded-xl px-8 py-12 shadow-lg ring-2 ring-muted/50">
              {/* No Search Results */}
              <div className="relative mb-8 flex justify-center">
                <div className="animate-float">
                  <div className="border-foreground/10 flex h-36 w-36 items-center justify-center rounded-full border-4 border-white bg-orange-50 shadow-xl">
                    <Utensils className="text-primary h-12 w-12" />
                  </div>
                </div>
              </div>

              {/* Text Content */}
              <h2 className="text-foreground mb-2 text-2xl font-bold sm:text-3xl">
                No Recipes Found
              </h2>
              <p className="text-muted-foreground mx-auto mb-6 max-w-md leading-relaxed">
                No recipes match your search &quot;<span className="font-semibold">{searchQuery}</span>&quot;. Try adjusting your search terms.
              </p>

              {/* Clear Search Button */}
              <button
                onClick={() => setSearchQuery("")}
                className="text-primary hover:text-primary/80 font-semibold transition-colors"
              >
                Clear search
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <RecipeViewDialog open={isViewOpen} onOpenChange={setIsViewOpen} recipeId={viewRecipeId} />

      <RecipeFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        recipe={selectedRecipe}
        profileId={profileId}
        onRecipeUpdated={handleRecipeUpdated}
      />

      <RecipeDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        recipe={selectedRecipe}
        onRecipeDeleted={handleRecipeDeleted}
      />
    </div>
  );
}
