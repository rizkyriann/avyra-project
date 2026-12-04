"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Apple,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Flame,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toCsv } from "@/lib/utils/csv";

interface FoodCategory {
  id: string;
  name: string;
}

interface Food {
  id: string;
  name: string;
  categoryId: string;
  category: FoodCategory;
  servingType: string;
  servingWeight: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  description: string | null;
  deletedAt: string | null;
}

interface Pagination {
  nextCursor: string | null;
  hasMore: boolean;
}

interface FoodFormValues {
  name: string;
  categoryId: string;
  servingType: string;
  servingWeight: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  sodium: string;
  description: string;
}

interface ImportSummary {
  totalRows: number;
  imported: number;
  failed: number;
}

interface ImportErrorRow {
  row: number;
  field: string;
  issue: string;
}

const EMPTY_FORM: FoodFormValues = {
  name: "",
  categoryId: "",
  servingType: "gram",
  servingWeight: "100",
  calories: "0",
  protein: "0",
  carbs: "0",
  fat: "0",
  fiber: "0",
  sugar: "0",
  sodium: "0",
  description: "",
};

const selectClass =
  "border-input bg-background focus:border-ring/60 h-8 rounded-md border px-2.5 text-sm outline-none transition-colors";

const NUTRITION_FIELDS = [
  { field: "servingWeight", label: "Serving weight", unit: "g" },
  { field: "calories", label: "Calories", unit: "kcal" },
  { field: "protein", label: "Protein", unit: "g" },
  { field: "carbs", label: "Carbs", unit: "g" },
  { field: "fat", label: "Fat", unit: "g" },
  { field: "fiber", label: "Fiber", unit: "g" },
  { field: "sugar", label: "Sugar", unit: "g" },
  { field: "sodium", label: "Sodium", unit: "mg" },
] as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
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
        <div className="bg-muted h-4 w-36 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-24 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-24 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-16 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-40 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted ml-auto h-8 w-16 rounded" />
      </td>
    </tr>
  );
}

function EmptyState() {
  return (
    <tr>
      <td colSpan={6} className="px-4 py-12 text-center">
        <p className="font-semibold">No foods found</p>
        <p className="text-muted-foreground mt-1 text-sm">Try adjusting your search or filter.</p>
      </td>
    </tr>
  );
}

export function AdminFoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ nextCursor: null, hasMore: false });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [form, setForm] = useState<FoodFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Food | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [importErrors, setImportErrors] = useState<ImportErrorRow[]>([]);
  const [exporting, setExporting] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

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
      try {
        const response = await fetch("/api/v1/admin/categories?limit=100");
        if (!response.ok) return;
        const payload = await response.json();
        if (!cancelled) {
          const nextCategories = payload.data ?? [];
          setCategories(nextCategories);

          const createName = new URLSearchParams(window.location.search).get("createName")?.trim();
          if (createName) {
            setEditingFood(null);
            setForm({
              ...EMPTY_FORM,
              name: createName.slice(0, 150),
              categoryId: nextCategories[0]?.id ?? "",
            });
            setFormOpen(true);
            window.history.replaceState({}, "", "/admin/foods");
          }
        }
      } catch {
        if (!cancelled) setFeedback({ type: "error", message: "Kategori gagal dimuat." });
      }
    }

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadFoods() {
      setLoading(true);
      const params = new URLSearchParams({
        limit: "12",
        includeDeleted: String(includeDeleted),
      });
      if (search) params.set("search", search);
      if (categoryId) params.set("categoryId", categoryId);
      if (cursor) params.set("cursor", cursor);

      try {
        const response = await fetch(`/api/v1/admin/foods?${params.toString()}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(errorMessage(payload, "Food gagal dimuat."));
        if (!cancelled) {
          setFoods(payload.data ?? []);
          setPagination(payload.pagination ?? { nextCursor: null, hasMore: false });
        }
      } catch (error) {
        if (!cancelled) {
          setFeedback({
            type: "error",
            message: error instanceof Error ? error.message : "Food gagal dimuat.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadFoods();
    return () => {
      cancelled = true;
    };
  }, [categoryId, cursor, includeDeleted, refreshToken, search]);

  const hasFilters = Boolean(searchInput.trim() || categoryId || includeDeleted);

  function resetPagination() {
    setCursor(null);
    setCursorHistory([]);
  }

  function clearAllFilters() {
    setSearchInput("");
    setSearch("");
    setCategoryId("");
    setIncludeDeleted(false);
    resetPagination();
  }

  function openCreateForm() {
    setEditingFood(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? "" });
    setFormOpen(true);
  }

  function openEditForm(food: Food) {
    setEditingFood(food);
    setForm({
      name: food.name,
      categoryId: food.categoryId,
      servingType: food.servingType,
      servingWeight: String(food.servingWeight),
      calories: String(food.calories),
      protein: String(food.protein),
      carbs: String(food.carbs),
      fat: String(food.fat),
      fiber: String(food.fiber),
      sugar: String(food.sugar),
      sodium: String(food.sodium),
      description: food.description ?? "",
    });
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      name: form.name,
      categoryId: form.categoryId,
      servingType: form.servingType,
      servingWeight: Number(form.servingWeight),
      calories: Number(form.calories),
      protein: Number(form.protein),
      carbs: Number(form.carbs),
      fat: Number(form.fat),
      fiber: Number(form.fiber),
      sugar: Number(form.sugar),
      sodium: Number(form.sodium),
      description: form.description.trim() || null,
    };
    const endpoint = editingFood ? `/api/v1/admin/foods/${editingFood.id}` : "/api/v1/admin/foods";

    try {
      const response = await fetch(endpoint, {
        method: editingFood ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const responsePayload = await response.json();
      if (!response.ok) throw new Error(errorMessage(responsePayload, "Food gagal disimpan."));

      setFormOpen(false);
      setFeedback({ type: "success", message: editingFood ? "Food diperbarui." : "Food dibuat." });
      resetPagination();
      setRefreshToken((value) => value + 1);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Food gagal disimpan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/v1/admin/foods/${deleteTarget.id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessage(payload, "Food gagal dihapus."));
      setFeedback({ type: "success", message: `${deleteTarget.name} dipindahkan ke arsip.` });
      setRefreshToken((value) => value + 1);
      setDeleteTarget(null);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Food gagal dihapus.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleImport() {
    if (!csvFile) return;

    setImporting(true);
    setFeedback(null);
    const formData = new FormData();
    formData.set("file", csvFile);

    try {
      const response = await fetch("/api/v1/admin/foods/import", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessage(payload, "CSV gagal diimpor."));

      const summary = payload.summary as ImportSummary;
      const errors = (payload.errors ?? []) as ImportErrorRow[];
      setImportSummary(summary);
      setImportErrors(errors);
      setCsvFile(null);
      if (csvInputRef.current) csvInputRef.current.value = "";
      setFeedback({
        type: errors.length > 0 ? "error" : "success",
        message:
          errors.length > 0
            ? `${summary.imported} food diimpor, ${errors.length} issue perlu diperiksa.`
            : `${summary.imported} food berhasil diimpor.`,
      });
      resetPagination();
      setRefreshToken((value) => value + 1);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "CSV gagal diimpor.",
      });
    } finally {
      setImporting(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setFeedback(null);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (categoryId) params.set("categoryId", categoryId);
    params.set("includeDeleted", String(includeDeleted));

    try {
      const response = await fetch(`/api/v1/admin/foods/export?${params.toString()}`);
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(errorMessage(payload, "CSV gagal diekspor."));
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "foods-export.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: "success", message: "CSV food berhasil diunduh." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "CSV gagal diekspor.",
      });
    } finally {
      setExporting(false);
    }
  }

  function downloadErrorCsv() {
    const csv = toCsv(
      ["row", "field", "issue"],
      importErrors.map((error) => [error.row, error.field, error.issue]),
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "foods-import-errors.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function updateField(field: keyof FoodFormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <AdminPageShell
      title="Food database"
      description="Kelola data nutrisi terkurasi untuk seluruh pengguna Avyra."
      current="foods"
      actions={
        <>
          <Button
            className="h-8 px-3.5"
            onClick={openCreateForm}
            disabled={categories.length === 0}
          >
            <Plus className="size-4" />
            Add food
          </Button>
          <AdminLogoutButton />
        </>
      }
    >
      <Card size="sm" className="shadow-sm">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Bulk food tools</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Import CSV dengan kategori aktif atau export sesuai filter yang sedang dipakai.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={csvInputRef}
              id="food-csv-file"
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                setCsvFile(event.target.files?.[0] ?? null);
                setImportSummary(null);
                setImportErrors([]);
                setFeedback(null);
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => csvInputRef.current?.click()}
              disabled={importing}
              className="h-8 px-3"
            >
              <FileUp className="size-4" />
              Choose CSV
            </Button>
            {csvFile && (
              <span
                className="text-muted-foreground max-w-48 truncate text-xs"
                title={csvFile.name}
              >
                {csvFile.name}
              </span>
            )}
            <Button
              type="button"
              onClick={() => void handleImport()}
              disabled={!csvFile || importing}
              className="h-8 px-3"
            >
              <Upload className="size-4" />
              {importing ? "Importing..." : "Import"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExport()}
              disabled={exporting}
              className="h-8 px-3"
            >
              <Download className="size-4" />
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {importSummary && (
        <Card size="sm" className="shadow-sm">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="text-success size-4" aria-hidden="true" />
                <strong>{importSummary.imported}</strong> imported
              </span>
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="text-warning size-4" aria-hidden="true" />
                <strong>{importSummary.failed}</strong> failed
              </span>
              <span className="text-muted-foreground">{importSummary.totalRows} total rows</span>
            </div>
            {importErrors.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={downloadErrorCsv}
                className="h-8 px-3"
              >
                <Download className="size-4" />
                Download error CSV
              </Button>
            )}
          </CardContent>
        </Card>
      )}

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
            placeholder="Search food or category..."
            className="bg-background h-8 rounded-md pl-8 text-sm"
            aria-label="Search food or category"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              resetPagination();
            }}
            className={selectClass}
            aria-label="Filter category"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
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
            onClick={clearAllFilters}
            disabled={!hasFilters}
            className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 transition-colors hover:underline disabled:pointer-events-none disabled:opacity-40"
          >
            Reset
          </button>
        </div>
      </div>

      <Card size="sm" className="shadow-sm">
        <CardHeader className="border-border/60 flex flex-row items-center justify-between gap-3 border-b px-4 py-3">
          <CardTitle className="text-sm font-semibold">Foods</CardTitle>
          <span className="text-muted-foreground text-xs">{foods.length} foods</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border/60 text-muted-foreground border-b text-left text-[10px] font-semibold tracking-wider uppercase">
                  <th className="px-4 py-2">Food</th>
                  <th className="px-4 py-2">Category</th>
                  <th className="px-4 py-2">Serving</th>
                  <th className="px-4 py-2">Calories</th>
                  <th className="px-4 py-2">Macros</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-border/60 divide-y">
                {loading ? (
                  Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
                ) : foods.length === 0 ? (
                  <EmptyState />
                ) : (
                  foods.map((food) => (
                    <tr
                      key={food.id}
                      className={
                        food.deletedAt
                          ? "bg-muted/30 text-muted-foreground"
                          : "hover:bg-muted/40 transition-colors"
                      }
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{food.name}</div>
                        {food.deletedAt && (
                          <span className="text-destructive text-xs">Archived</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">{food.category.name}</td>
                      <td className="px-4 py-2.5">
                        {formatNumber(food.servingWeight)}g / {food.servingType}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {formatNumber(food.calories)} kcal
                      </td>
                      <td className="text-muted-foreground px-4 py-2.5 text-xs">
                        P {formatNumber(food.protein)}g · C {formatNumber(food.carbs)}g · F{" "}
                        {formatNumber(food.fat)}g
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          {!food.deletedAt && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => openEditForm(food)}
                                aria-label={`Edit ${food.name}`}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="icon-sm"
                                onClick={() => setDeleteTarget(food)}
                                aria-label={`Archive ${food.name}`}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-border/60 flex items-center justify-between border-t px-4 py-2.5">
            <span className="text-muted-foreground text-xs">{foods.length} foods</span>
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
        <DialogContent className="max-h-[90vh] overflow-hidden rounded-xl p-0 sm:max-w-xl [&>button.absolute]:hidden">
          <div className="flex max-h-[90vh] flex-col">
            {/* Header */}
            <div className="border-border bg-card flex items-center justify-between gap-3 border-b px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="bg-primary/10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                  <Apple className="text-primary h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-foreground truncate text-base leading-tight font-semibold">
                    {editingFood ? "Edit food" : "Add food"}
                  </h2>
                  <p className="text-muted-foreground truncate text-xs">
                    {editingFood
                      ? "Update the curated nutrition data"
                      : "Add a new food to the nutrition database"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close dialog"
                className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form body */}
            <form
              id="food-form"
              onSubmit={handleSave}
              className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="food-name" className="text-sm font-semibold">
                  Food name
                </Label>
                <Input
                  id="food-name"
                  required
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="e.g. Oatmeal, Fried rice..."
                  className="h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="food-category" className="text-sm font-semibold">
                  Category
                </Label>
                <select
                  id="food-category"
                  required
                  value={form.categoryId}
                  onChange={(event) => updateField("categoryId", event.target.value)}
                  className="border-input bg-background focus:border-ring focus:ring-ring/30 h-11 w-full rounded-lg border px-3 text-sm outline-none focus:ring-3"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="food-serving-type" className="text-sm font-semibold">
                  Serving type
                </Label>
                <Input
                  id="food-serving-type"
                  required
                  value={form.servingType}
                  onChange={(event) => updateField("servingType", event.target.value)}
                  placeholder="gram, piece, cup"
                  className="h-11"
                />
              </div>

              {/* Nutrition fields */}
              <div className="sm:col-span-2">
                <div className="bg-primary/10 text-primary mb-2.5 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="text-[11px] font-bold tracking-[0.1em] uppercase">
                    Nutrition per serving
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:grid-cols-4">
                  {NUTRITION_FIELDS.map(({ field, label, unit }) => (
                    <div key={field} className="space-y-1.5">
                      <Label htmlFor={`food-${field}`} className="text-xs font-medium">
                        {label}
                      </Label>
                      <div className="relative">
                        <Input
                          id={`food-${field}`}
                          required
                          type="number"
                          min="0"
                          step="any"
                          value={form[field]}
                          onChange={(event) => updateField(field, event.target.value)}
                          className="h-10 [appearance:textfield] pr-10 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium">
                          {unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="food-description" className="text-sm font-semibold">
                  Description
                </Label>
                <textarea
                  id="food-description"
                  value={form.description}
                  onChange={(event) => updateField("description", event.target.value)}
                  rows={2}
                  placeholder="Short description (optional)"
                  className="border-input bg-background focus:border-ring focus:ring-ring/30 min-h-20 w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none focus:ring-3"
                />
              </div>
            </form>

            {/* Footer */}
            <div className="bg-muted/20 border-border flex shrink-0 items-center justify-end gap-2 border-t px-4 py-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="h-10 px-4 text-sm font-medium"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="food-form"
                disabled={saving || !form.categoryId}
                className="h-10 gap-1.5 px-4 text-sm font-semibold shadow-sm"
              >
                <Plus className="size-4" aria-hidden="true" />
                {saving ? "Saving..." : editingFood ? "Save changes" : "Save food"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="overflow-hidden rounded-xl p-2 sm:max-w-md">
          <div className="p-2.5">
            <div className="bg-destructive/10 mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full">
              <Trash2 className="text-destructive h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-center text-lg font-bold">Archive food?</h2>
            <div className="bg-muted mx-auto mt-3 w-full max-w-[260px] rounded-xl px-4 py-2.5 text-center">
              <p className="text-foreground truncate text-sm font-semibold">{deleteTarget?.name}</p>
            </div>
            <p className="text-muted-foreground mx-auto mt-3 max-w-[280px] text-center text-sm leading-relaxed">
              Food ini akan dipindahkan ke arsip dan tidak lagi tampil di daftar aktif. Kamu bisa
              menampilkannya kembali kapan saja.
            </p>
            <div className="mt-5 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                className="bg-destructive hover:bg-destructive/90 flex-1 text-white"
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {deleting ? "Archiving..." : "Archive"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminPageShell>
  );
}
