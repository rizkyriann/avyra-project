"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Button3D } from "react-3d-button";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";

import type { Recipe } from "./types";

interface RecipeDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipe: Recipe | null;
  onRecipeDeleted: (recipeId: string) => void;
}

export default function RecipeDeleteDialog({
  open,
  onOpenChange,
  recipe,
  onRecipeDeleted,
}: RecipeDeleteDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    if (!recipe) return;

    try {
      setIsLoading(true);

      const res = await fetch(`/api/v1/recipes/${recipe.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to delete recipe");
      }

      onRecipeDeleted(recipe.id);
      toast.success("Recipe deleted successfully");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete recipe");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-xl p-2 sm:max-w-md">
        <div className="p-2.5">
          {/* Icon */}
          <div className="bg-destructive/10 mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full">
            <AlertTriangle className="text-destructive h-8 w-8" />
          </div>

          {/* Title */}
          <h2 className="text-center text-xl font-bold">Delete Recipe?</h2>

          {/* Description */}
          <p className="text-muted-foreground mx-auto mt-2 max-w-65 text-center text-sm leading-6">
            You&apos;re about to permanently delete
          </p>

          <div className="bg-muted mx-auto mt-3 w-full max-w-65 rounded-xl px-4 py-2.5 text-center">
            <p className="text-foreground truncate text-sm font-semibold">{recipe?.name}</p>
          </div>

          <p className="text-muted-foreground mx-auto mt-2 max-w-65 text-center text-sm leading-2">
            This action <span className="font-semibold">cannot be undone</span>. Historical meal
            logs that use this recipe will remain available.
          </p>

          {/* Buttons */}
          <div className="mt-4 flex gap-3">
            <Button3D
              type="secondary"
              size="md"
              rounded="lg"
              disabled={isLoading}
              onPress={() => onOpenChange(false)}
              className="nutrilog-3d-button flex-1"
            >
              Cancel
            </Button3D>

            <Button3D
              type="danger"
              size="md"
              rounded="lg"
              disabled={isLoading}
              loading={isLoading}
              loadingText="Deleting..."
              onPress={handleDelete}
              className="nutrilog-3d-button flex-1"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button3D>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
