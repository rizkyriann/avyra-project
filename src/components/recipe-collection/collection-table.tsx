"use client";

import Image from "next/image";
import { ChefHat } from "lucide-react";
import { Button3D } from "react-3d-button";
import type { PublicRecipeListItem } from "./types";

interface CollectionTableProps {
  items: PublicRecipeListItem[];
  loading: boolean;
  searching: boolean;
  savingId: string | null;
  onView: (recipe: PublicRecipeListItem) => void;
  onSave: (recipe: PublicRecipeListItem) => void;
}

function formatNumber(value: number, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-3 py-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-muted size-10 shrink-0 rounded-lg" />
          <div className="space-y-1.5">
            <div className="bg-muted h-3.5 w-32 rounded" />
            <div className="bg-muted h-3 w-20 rounded" />
          </div>
        </div>
      </td>
      <td className="px-3 py-3 sm:px-4">
        <div className="bg-muted h-3.5 w-16 rounded" />
      </td>
      <td className="hidden px-3 py-3 sm:px-4 md:table-cell">
        <div className="bg-muted h-3.5 w-12 rounded" />
      </td>
      <td className="hidden px-3 py-3 sm:px-4 md:table-cell">
        <div className="bg-muted h-3.5 w-16 rounded" />
      </td>
      <td className="hidden px-3 py-3 sm:px-4 md:table-cell">
        <div className="bg-muted h-3.5 w-10 rounded" />
      </td>
      <td className="px-3 py-3 text-right sm:px-4">
        <div className="bg-muted ml-auto h-7 w-16 rounded" />
      </td>
    </tr>
  );
}

function EmptyRow({ searching }: { searching: boolean }) {
  return (
    <tr>
      <td colSpan={6} className="px-4 py-14 text-center">
        <div className="mx-auto max-w-sm">
          <div className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl">
            <ChefHat className="size-6" aria-hidden="true" />
          </div>
          <p className="text-foreground font-semibold">
            {searching ? "Resep tidak ditemukan" : "Belum ada resep publik"}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {searching
              ? "Coba kata kunci lain untuk menemukan inspirasi baru."
              : "Koleksi resep pilihan akan muncul di sini."}
          </p>
        </div>
      </td>
    </tr>
  );
}

export function CollectionTable({
  items,
  loading,
  searching,
  savingId,
  onView,
  onSave,
}: CollectionTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-border/60 text-muted-foreground border-b text-left text-[10px] font-semibold tracking-wider uppercase">
            <th className="px-3 py-2.5 sm:px-4">Recipe</th>
            <th className="px-3 py-2.5 sm:px-4">Calories</th>
            <th className="hidden px-3 py-2.5 sm:px-4 md:table-cell">Protein</th>
            <th className="hidden px-3 py-2.5 sm:px-4 md:table-cell">Serving</th>
            <th className="hidden px-3 py-2.5 sm:px-4 md:table-cell">Ingredients</th>
            <th className="px-3 py-2.5 text-right sm:px-4">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-border/60 divide-y">
          {loading ? (
            Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
          ) : items.length === 0 ? (
            <EmptyRow searching={searching} />
          ) : (
            items.map((recipe) => (
              <tr
                key={recipe.id}
                tabIndex={0}
                onClick={() => onView(recipe)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onView(recipe);
                  }
                }}
                className="hover:bg-muted/35 focus-visible:bg-muted/35 cursor-pointer transition-colors focus-visible:outline-none"
              >
                <td className="max-w-[260px] px-3 py-2.5 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="border-border bg-primary/5 relative size-10 shrink-0 overflow-hidden rounded-lg border">
                      {recipe.photoUrl ? (
                        <Image
                          src={recipe.photoUrl}
                          alt=""
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <ChefHat
                          className="text-primary/60 absolute inset-0 m-auto size-5"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-foreground truncate font-semibold">{recipe.name}</p>
                      {recipe.description && (
                        <p className="text-muted-foreground mt-0.5 truncate text-xs">
                          {recipe.description}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="text-foreground px-3 py-2.5 font-semibold whitespace-nowrap sm:px-4">
                  {formatNumber(recipe.caloriesPerServe, 0)} kcal
                </td>
                <td className="text-muted-foreground hidden px-3 py-2.5 whitespace-nowrap sm:px-4 md:table-cell">
                  {formatNumber(recipe.proteinPerServe)}g
                </td>
                <td className="text-muted-foreground hidden px-3 py-2.5 whitespace-nowrap sm:px-4 md:table-cell">
                  {recipe.totalServings != null
                    ? `${recipe.totalServings} servings`
                    : `${formatNumber(recipe.cookedWeightGrams ?? 0, 0)}g cooked`}
                </td>
                <td className="text-muted-foreground hidden px-3 py-2.5 sm:px-4 md:table-cell">
                  {recipe.ingredientCount}
                </td>
                <td className="px-3 py-2.5 sm:px-4">
                  <div
                    className="flex justify-end gap-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button3D
                      type="secondary"
                      size="md"
                      rounded="lg"
                      onPress={() => onView(recipe)}
                      aria-label={`View ${recipe.name}`}
                      className="nutrilog-3d-button"
                    >
                      View
                    </Button3D>
                    <Button3D
                      type="success"
                      size="md"
                      rounded="lg"
                      disabled={savingId === recipe.id}
                      aria-label={`Save ${recipe.name}`}
                      loading={savingId === recipe.id}
                      loadingText="Saving..."
                      onPress={() => onSave(recipe)}
                      className="nutrilog-3d-button"
                    >
                      Save
                    </Button3D>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export { EmptyRow };
