"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, Command } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Food {
  id: string;
  name: string;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface CommandPaletteProps {
  profileId: string;
  onFoodSelected: (food: Food) => void;
}

export default function CommandPalette({
  profileId,
  onFoodSelected,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Listen for Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
        setSearchQuery("");
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      if (searchQuery.trim()) {
        fetchFoods();
      } else {
        setFoods([]);
      }
      setSelectedIndex(0);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, open]);

  const fetchFoods = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `/api/v1/foods?search=${encodeURIComponent(searchQuery)}&profileId=${profileId}&limit=8`
      );
      if (!res.ok) throw new Error("Failed to fetch foods");
      const data = await res.json();
      setFoods(data || []);
    } catch (error) {
      console.error("Failed to fetch foods:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (food: Food) => {
    onFoodSelected(food);
    setOpen(false);
    setSearchQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % foods.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + foods.length) % foods.length);
    } else if (e.key === "Enter" && foods[selectedIndex]) {
      e.preventDefault();
      handleSelect(foods[selectedIndex]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md gap-0 p-0">
        <div className="border-b p-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Quick log food... (Ctrl+K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              className="border-0 shadow-none"
            />
            <kbd className="pointer-events-none ml-auto inline-flex h-6 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-xs font-medium text-muted-foreground opacity-100">
              <Command className="h-3 w-3" />K
            </kbd>
          </div>
        </div>

        {isLoading && (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Searching foods...
          </div>
        )}

        {!isLoading && foods.length > 0 && (
          <div className="max-h-80 overflow-y-auto">
            {foods.map((food, idx) => (
              <button
                key={food.id}
                onClick={() => handleSelect(food)}
                className={cn(
                  "w-full px-4 py-3 text-left transition-colors hover:bg-accent",
                  selectedIndex === idx && "bg-accent"
                )}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{food.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {food.calories.toFixed(0)} cal per {food.servingWeight}g
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {!isLoading && searchQuery && foods.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No foods found for "{searchQuery}"
          </div>
        )}

        {!isLoading && !searchQuery && foods.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Start typing to search for foods...
          </div>
        )}

        <div className="border-t bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
          <p>
            ↑↓ to navigate • <kbd className="rounded bg-background px-1">Enter</kbd> to select •{" "}
            <kbd className="rounded bg-background px-1">ESC</kbd> to close
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
