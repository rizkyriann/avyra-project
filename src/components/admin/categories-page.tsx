"use client";

import { FormEvent, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, Tags } from "lucide-react";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Category {
  id: string;
  name: string;
  deletedAt: string | null;
  _count?: { foods: number };
}

interface Pagination {
  nextCursor: string | null;
  hasMore: boolean;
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
        <div className="bg-muted h-4 w-40 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-24 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted ml-auto h-8 w-20 rounded" />
      </td>
    </tr>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <tr>
      <td colSpan={3} className="px-4 py-12 text-center">
        <Tags className="text-muted-foreground mx-auto size-8" aria-hidden="true" />
        <p className="mt-3 font-semibold">No categories found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {filtered ? "Try adjusting your search or filters." : "Create the first food category."}
        </p>
      </td>
    </tr>
  );
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ nextCursor: null, hasMore: false });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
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

    async function loadCategories() {
      setLoading(true);
      const params = new URLSearchParams({
        limit: "12",
        includeDeleted: String(includeDeleted),
      });
      if (search) params.set("search", search);
      if (cursor) params.set("cursor", cursor);

      try {
        const response = await fetch(`/api/v1/admin/categories?${params.toString()}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(errorMessage(payload, "Kategori gagal dimuat."));
        if (!cancelled) {
          setCategories(payload.data ?? []);
          setPagination(payload.pagination ?? { nextCursor: null, hasMore: false });
        }
      } catch (error) {
        if (!cancelled) {
          setFeedback({
            type: "error",
            message: error instanceof Error ? error.message : "Kategori gagal dimuat.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCategories();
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
    setEditingCategory(null);
    setName("");
    setFeedback(null);
    setFormOpen(true);
  }

  function openEditForm(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setFeedback(null);
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFeedback({ type: "error", message: "Nama kategori wajib diisi." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    const endpoint = editingCategory
      ? `/api/v1/admin/categories/${editingCategory.id}`
      : "/api/v1/admin/categories";

    try {
      const response = await fetch(endpoint, {
        method: editingCategory ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessage(payload, "Kategori gagal disimpan."));

      setFormOpen(false);
      setFeedback({
        type: "success",
        message: editingCategory ? "Kategori diperbarui." : "Kategori dibuat.",
      });
      resetPagination();
      setRefreshToken((value) => value + 1);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Kategori gagal disimpan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const response = await fetch(`/api/v1/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessage(payload, "Kategori gagal diarsipkan."));

      setFeedback({ type: "success", message: `${deleteTarget.name} dipindahkan ke arsip.` });
      setDeleteTarget(null);
      resetPagination();
      setRefreshToken((value) => value + 1);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Kategori gagal diarsipkan.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminPageShell
      title="Categories"
      description="Kelola taxonomy makanan dan lihat kategori yang masih dipakai."
      current="categories"
      actions={
        <>
          <Button className="h-8 px-3.5" onClick={openCreateForm}>
            <Plus className="size-4" />
            Add category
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
            placeholder="Search categories..."
            className="bg-background h-8 rounded-md pl-8 text-sm"
            aria-label="Search categories"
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
          <CardTitle className="text-sm font-semibold">Food categories</CardTitle>
          <span className="text-muted-foreground text-xs">{categories.length} categories</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border/60 text-muted-foreground border-b text-left text-[10px] font-semibold tracking-wider uppercase">
                  <th className="px-4 py-2">Category</th>
                  <th className="px-4 py-2">Active foods</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-border/60 divide-y">
                {loading ? (
                  Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
                ) : categories.length === 0 ? (
                  <EmptyState filtered={Boolean(searchInput.trim() || includeDeleted)} />
                ) : (
                  categories.map((category) => {
                    const activeFoodCount = category._count?.foods ?? 0;
                    const archived = Boolean(category.deletedAt);

                    return (
                      <tr
                        key={category.id}
                        className={
                          archived
                            ? "bg-muted/30 text-muted-foreground"
                            : "hover:bg-muted/40 transition-colors"
                        }
                      >
                        <td className="px-4 py-2.5">
                          <div className="font-medium">{category.name}</div>
                          {archived && <span className="text-destructive text-xs">Archived</span>}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums">{activeFoodCount}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            {!archived && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => openEditForm(category)}
                                  aria-label={`Edit ${category.name}`}
                                >
                                  <Pencil className="size-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="icon-sm"
                                  onClick={() => setDeleteTarget(category)}
                                  disabled={activeFoodCount > 0}
                                  title={
                                    activeFoodCount > 0
                                      ? "Pindahkan food aktif ke kategori lain terlebih dahulu"
                                      : "Archive category"
                                  }
                                  aria-label={`Archive ${category.name}`}
                                >
                                  <Trash2 className="size-4" />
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
            <span className="text-muted-foreground text-xs">{categories.length} categories</span>
            <div className="flex items-center gap-2">
              <Button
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
                variant="outline"
                size="sm"
                disabled={!pagination.hasMore || !pagination.nextCursor || loading}
                onClick={() => {
                  if (!pagination.nextCursor) return;
                  setCursorHistory((history) => [...history, cursor ?? ""]);
                  setCursor(pagination.nextCursor);
                }}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="rounded-xl sm:max-w-md">
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <div className="bg-primary/10 text-primary mb-3 flex size-10 items-center justify-center rounded-lg">
                <Tags className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold">
                {editingCategory ? "Edit category" : "Add category"}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Gunakan nama singkat yang mudah dikenali saat mengelola food.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category-name">Category name</Label>
              <Input
                id="category-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={50}
                required
                autoFocus
                placeholder="e.g. Grains, Protein"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <Plus className="size-4" />
                {saving ? "Saving..." : editingCategory ? "Save changes" : "Save category"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="rounded-xl sm:max-w-md">
          <div className="space-y-4">
            <div className="bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-full">
              <Trash2 className="size-5" aria-hidden="true" />
            </div>
            <div className="text-center">
              <h2 className="text-lg font-bold">Archive category?</h2>
              <p className="text-muted-foreground mt-2 text-sm">
                <strong className="text-foreground">{deleteTarget?.name}</strong> akan disembunyikan
                dari daftar aktif. Data food historis tetap aman.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                <Trash2 className="size-4" />
                {deleting ? "Archiving..." : "Archive"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminPageShell>
  );
}
