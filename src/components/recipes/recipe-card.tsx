"use client";

import Image from "next/image";
import { Flame, ChefHat, Users, Trash2, Scale } from "lucide-react";
import { Button3D } from "react-3d-button";
import { Button } from "@/components/ui/button";
import type { Recipe } from "./types";

interface RecipeCardProps {
  recipe: Recipe;
  onView: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => void;
}

export default function RecipeCard({
  recipe,
  onView,
  onDelete,
}: RecipeCardProps) {
  return (
    <div className="group border-2 border-muted bg-card overflow-hidden rounded-xl shadow-lg ring-2 ring-muted/50 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      {/* IMAGE */}
      <div className="relative aspect-video overflow-hidden">
        {recipe.photoUrl ? (
          <Image
            src={recipe.photoUrl}
            alt={recipe.name}
            fill
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="bg-primary/5 flex h-full items-center justify-center">
            <div className="text-center">
              <ChefHat className="text-primary/40 mx-auto mb-2 size-10" aria-hidden="true" />
              <p className="text-muted-foreground text-xs">No image available</p>
            </div>
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* Calories Badge */}
        <div className="border-border/70 bg-card/95 text-foreground absolute top-3 left-2 flex items-center gap-1 rounded-full border px-2 py-1 shadow-sm backdrop-blur">
          <Flame className="text-accent size-3" aria-hidden="true" />
          <span className="text-xs font-bold">{recipe.caloriesPerServe.toFixed(0)} kcal</span>
        </div>

      </div>

      {/* CONTENT AREA - Adjusted spacing for better vertical rhythm */}
      <div className="space-y-2 p-2.5">
        {/* TITLE & DESCRIPTION */}
        <div className="space-y-0.5">
          <h3 className="group-hover:text-primary line-clamp-2 text-base font-bold transition-colors">
            {recipe.name}
          </h3>

        </div>

        {/* META DATA - Tightened layout */}
        <div className="flex flex-wrap gap-1.5 pb-0.5">
          {recipe.totalServings && (
            <div className="bg-muted text-muted-foreground flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]">
              <Users className="size-3.5" aria-hidden="true" />
              {recipe.totalServings} servings
            </div>
          )}

          {recipe.cookedWeightGrams && (
            <div className="bg-muted text-muted-foreground flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]">
              <Scale className="size-3.5" aria-hidden="true" />
              {recipe.cookedWeightGrams} g
            </div>
          )}
        </div>

        {/* NUTRITION GRID - Optimized padding and background */}
        <div className="border-primary/20 bg-primary/5 grid grid-cols-3 gap-1 rounded-lg border p-1.5">
          <div className="border-primary/10 border-r text-center">
            <p className="text-primary text-base font-bold tabular-nums">
              {recipe.proteinPerServe.toFixed(1)}g
            </p>
            <p className="text-muted-foreground text-[9px] font-medium tracking-wider uppercase">
              Protein
            </p>
          </div>

          <div className="border-primary/10 border-r text-center">
            <p className="text-primary text-base font-bold tabular-nums">
              {recipe.carbsPerServe.toFixed(1)}g
            </p>
            <p className="text-muted-foreground text-[9px] font-medium tracking-wider uppercase">
              Carbs
            </p>
          </div>

          <div className="text-center">
            <p className="text-primary text-base font-bold tabular-nums">
              {recipe.caloriesPerServe.toFixed(0)}
            </p>
            <p className="text-muted-foreground text-[9px] font-medium tracking-wider uppercase">
              Calories
            </p>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex gap-2 pt-0.5">
          <Button3D
            type="success"
            size="md"
            rounded="lg"
            onPress={() => onView(recipe)}
            className="nutrilog-3d-button min-h-11 flex-1"
          >
            View
          </Button3D>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(recipe)}
            aria-label={`Delete ${recipe.name}`}
            className="text-danger hover:text-danger hover:bg-danger/10 h-11 w-11 rounded-lg"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
