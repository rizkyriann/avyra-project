"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChefHat, ChevronLeft, ChevronRight, Pencil, Plus, Search, Sparkles, Trash2, X } from "lucide-react";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { RecipeFormDialog, type AdminRecipeDetail } from "@/components/admin/recipe-form-dialog";
import { RecipeImportDialog } from "@/components/admin/recipe-import-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface AdminRecipeListItem {
  id: string;
  name: string;
  photoUrl: string | null;
  description: string | null;
  totalServings: number | null;
  cookedWeightGrams: number | null;
  caloriesPerServe: number;
  proteinPerServe: number;
  ingredientCount: number;
  deletedAt: string | null;
}

interface Pagination {
  cursor: string | null;
  hasMore: boolean;
}

function formatNumber(value: number, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const error = payload.error;
    if (typeof error === "object" && error !== null && "message" in error) {
      return typeof error.message === "string" ? error.message : fallback;
    }
  }
  return fallback;
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="bg-muted size-10 rounded-lg" />
          <div className="space-y-1.5">
            <div className="bg-muted h-3.5 w-36 rounded" />
            <div className="bg-muted h-3 w-24 rounded" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-3.5 w-20 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-3.5 w-16 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-3.5 w-10 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted ml-auto h-7 w-16 rounded" />
      </td>
    </tr>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <tr>
      <td colSpan={5} className="px-4 py-14 text-center">
        <div className="mx-auto max-w-sm">
          <div className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl">
            <ChefHat className="size-6" aria-hidden="true" />
          </div>
          <p className="font-semibold">{filtered ? "No recipes found" : "No public recipes yet"}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {filtered
              ? "Try adjusting your search or filter."
              : "Add the first recipe to start the public collection."}
          </p>
        </div>
      </td>
    </tr>
  );
}

export function AdminRecipesPage() {
  const [recipes, setRecipes] = useState<AdminRecipeListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ cursor: null, hasMore: false });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [selectedRecipe, setSelectedRecipe] = useState<AdminRecipeDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminRecipeListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setCursor(null);
      setCursorHistory([]);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecipes() {
      setLoading(true);
      const params = new URLSearchParams({
        limit: "12",
        includeDeleted: String(includeDeleted),
      });
      if (search) params.set("search", search);
      if (cursor) params.set("cursor", cursor);

      try {
        const response = await fetch(`/api/v1/admin/recipes?${params.toString()}`);
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(errorMessage(payload, "Recipe gagal dimuat."));

        if (!cancelled) {
          setRecipes(Array.isArray(payload?.data) ? payload.data : []);
          setPagination(payload?.pagination ?? { cursor: null, hasMore: false });
        }
      } catch (loadError) {
        if (!cancelled) {
          setFeedback({
            type: "error",
            message: loadError instanceof Error ? loadError.message : "Recipe gagal dimuat.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadRecipes();
    return () => {
      cancelled = true;
    };
  }, [cursor, includeDeleted, refreshToken, search]);

  const hasFilters = Boolean(searchInput.trim() || includeDeleted);

  function resetPagination() {
    setCursor(null);
    setCursorHistory([]);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setIncludeDeleted(false);
    resetPagination();
  }

  function openCreateForm() {
    setFormVersion((value) => value + 1);
    setSelectedRecipe(null);
    setFeedback(null);
    setFormOpen(true);
  }

  async function openEditForm(recipe: AdminRecipeListItem) {
    setLoadingDetail(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/v1/admin/recipes/${recipe.id}`);
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorMessage(payload, "Detail recipe gagal dimuat."));

      setSelectedRecipe(payload as AdminRecipeDetail);
      setFormVersion((value) => value + 1);
      setFormOpen(true);
    } catch (loadError) {
      setFeedback({
        type: "error",
        message: loadError instanceof Error ? loadError.message : "Detail recipe gagal dimuat.",
      });
    } finally {
      setLoadingDetail(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const response = await fetch(`/api/v1/admin/recipes/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorMessage(payload, "Recipe gagal diarsipkan."));

      setFeedback({ type: "success", message: `${deleteTarget.name} dipindahkan ke arsip.` });
      setDeleteTarget(null);
      setRefreshToken((value) => value + 1);
    } catch (deleteError) {
      setFeedback({
        type: "error",
        message: deleteError instanceof Error ? deleteError.message : "Recipe gagal diarsipkan.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminPageShell
      title="Public recipes"
      description="Kelola recipe kurasi yang bisa ditemukan dan disimpan oleh seluruh pengguna."
      current="recipes"
      actions={
        <>
          <Button variant="outline" className="h-8 px-3.5" onClick={() => { setFeedback(null); setImportOpen(true); }}>
            <Sparkles className="size-4" />
            Import with AI
          </Button>
          <Button className="h-8 px-3.5" onClick={openCreateForm}>
            <Plus className="size-4" />
            Add recipe
          </Button>
          <AdminLogoutButton />
        </>
      }
    >
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2 text-sm ${
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-success/30 bg-success/10 text-success"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search public recipes..."
            aria-label="Search public recipes"
            className="bg-background h-8 rounded-md pl-8 text-sm"
          />
        </div>
        <label className="text-muted-foreground flex h-8 cursor-pointer items-center gap-1.5 text-sm select-none">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(event) => {
              setIncludeDeleted(event.target.checked);
              resetPagination();
            }}
            className="accent-primary size-3.5"
          />
          Show archived
        </label>
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 transition-colors hover:underline disabled:pointer-events-none disabled:opacity-40"
        >
          Reset
        </button>
      </div>

      <Card size="sm" className="shadow-sm">
        <CardHeader className="border-border/60 flex flex-row items-center justify-between gap-3 border-b px-4 py-3">
          <CardTitle className="text-sm font-semibold">Recipe collection</CardTitle>
          <span className="text-muted-foreground text-xs">{recipes.length} recipes</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border/60 text-muted-foreground border-b text-left text-[10px] font-semibold tracking-wider uppercase">
                  <th className="px-4 py-2">Recipe</th>
                  <th className="px-4 py-2">Basis</th>
                  <th className="px-4 py-2">Calories</th>
                  <th className="px-4 py-2">Ingredients</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-border/60 divide-y">
                {loading ? (
                  Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
                ) : recipes.length === 0 ? (
                  <EmptyState filtered={hasFilters} />
                ) : (
                  recipes.map((recipe) => {
                    const archived = Boolean(recipe.deletedAt);

                    return (
                      <tr
                        key={recipe.id}
                        className={
                          archived
                            ? "bg-muted/30 text-muted-foreground"
                            : "hover:bg-muted/40 transition-colors"
                        }
                      >
                        <td className="max-w-[320px] px-4 py-2.5">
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
                                <ChefHat className="text-primary/60 absolute inset-0 m-auto size-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{recipe.name}</p>
                              {archived ? (
                                <span className="text-destructive text-xs">Archived</span>
                              ) : recipe.description ? (
                                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                  {recipe.description}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="text-muted-foreground px-4 py-2.5 whitespace-nowrap">
                          {recipe.totalServings != null
                            ? `${recipe.totalServings} servings`
                            : `${formatNumber(recipe.cookedWeightGrams ?? 0, 0)}g cooked`}
                        </td>
                        <td className="px-4 py-2.5 font-semibold whitespace-nowrap">
                          {formatNumber(recipe.caloriesPerServe, 0)} kcal
                        </td>
                        <td className="text-muted-foreground px-4 py-2.5 tabular-nums">
                          {recipe.ingredientCount}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            {!archived && (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => void openEditForm(recipe)}
                                  disabled={loadingDetail}
                                  aria-label={`Edit ${recipe.name}`}
                                >
                                  <Pencil className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="icon-sm"
                                  onClick={() => setDeleteTarget(recipe)}
                                  aria-label={`Archive ${recipe.name}`}
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-border/60 flex items-center justify-between border-t px-4 py-2.5">
            <span className="text-muted-foreground text-xs">{recipes.length} recipes</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={cursorHistory.length === 0 || loading}
                onClick={() => {
                  const previousCursor = cursorHistory[cursorHistory.length - 1] ?? null;
                  setCursorHistory((history) => history.slice(0, -1));
                  setCursor(previousCursor);
                }}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!pagination.hasMore || !pagination.cursor || loading}
                onClick={() => {
                  if (!pagination.cursor) return;
                  setCursorHistory((history) => [...history, cursor ?? ""]);
                  setCursor(pagination.cursor);
                }}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <RecipeFormDialog
        key={`${selectedRecipe?.id ?? "new"}-${formVersion}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        recipe={selectedRecipe}
        onSaved={(message) => {
          setFeedback({ type: "success", message });
          setRefreshToken((value) => value + 1);
        }}
      />

      <RecipeImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onPublished={(message) => {
          setFeedback({ type: "success", message });
          setRefreshToken((value) => value + 1);
        }}
      />

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="overflow-hidden rounded-xl p-2 sm:max-w-md">
          <div className="p-2.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              aria-label="Close archive confirmation"
              className="text-muted-foreground hover:bg-muted hover:text-foreground absolute top-3 right-3 flex size-8 items-center justify-center rounded-full"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
            <div className="bg-destructive/10 text-destructive mx-auto mb-3 flex size-12 items-center justify-center rounded-full">
              <Trash2 className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-center text-lg font-bold">Archive recipe?</h2>
            <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed">
              <strong className="text-foreground">{deleteTarget?.name}</strong> akan disembunyikan
              dari koleksi publik. Recipe yang sudah disimpan user tetap aman.
            </p>
            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-8 flex-1"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="h-8 flex-1"
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                {deleting ? "Archiving..." : "Archive"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminPageShell>
  );
}
