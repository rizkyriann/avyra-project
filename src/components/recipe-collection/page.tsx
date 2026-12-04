"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronLeft, ChevronRight, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CollectionTable } from "./collection-table";
import { CollectionViewDialog } from "./collection-view-dialog";
import type { PublicRecipeListItem, RecipeCollectionPagination } from "./types";

function errorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const error = payload.error;
    if (typeof error === "object" && error !== null && "message" in error) {
      return typeof error.message === "string" ? error.message : fallback;
    }
  }
  return fallback;
}

export default function RecipeCollectionPage() {
  const router = useRouter();
  const [items, setItems] = useState<PublicRecipeListItem[]>([]);
  const [pagination, setPagination] = useState<RecipeCollectionPagination>({
    cursor: null,
    hasMore: false,
  });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [viewRecipeId, setViewRecipeId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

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
      setError(null);

      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (cursor) params.set("cursor", cursor);

      try {
        const response = await fetch(`/api/v1/recipes/public?${params.toString()}`);
        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(errorMessage(payload, "Gagal memuat koleksi resep."));
        }

        if (!cancelled) {
          setItems(Array.isArray(payload?.data) ? payload.data : []);
          setPagination(payload?.pagination ?? { cursor: null, hasMore: false });
        }
      } catch (loadError) {
        if (!cancelled) {
          setItems([]);
          setError(loadError instanceof Error ? loadError.message : "Gagal memuat koleksi resep.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadRecipes();

    return () => {
      cancelled = true;
    };
  }, [cursor, search, refreshToken]);

  const handleSave = async (recipe: PublicRecipeListItem | string) => {
    const recipeId = typeof recipe === "string" ? recipe : recipe.id;
    setSavingId(recipeId);

    try {
      const response = await fetch(`/api/v1/recipes/public/${recipeId}/save`, {
        method: "POST",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(errorMessage(payload, "Resep gagal disimpan."));
      }

      toast.success("Resep berhasil disimpan ke resep saya", {
        action: {
          label: "Lihat resep saya",
          onClick: () => router.push("/recipes"),
        },
      });
      setViewRecipeId(null);
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Resep gagal disimpan.");
    } finally {
      setSavingId(null);
    }
  };

  const handleNext = () => {
    if (!pagination.cursor) return;
    setCursorHistory((history) => [...history, cursor ?? ""]);
    setCursor(pagination.cursor);
  };

  const handlePrevious = () => {
    const previousCursor = cursorHistory[cursorHistory.length - 1];
    setCursorHistory((history) => history.slice(0, -1));
    setCursor(previousCursor || null);
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-8 sm:py-6">
        <Card className="border-muted ring-muted/50 overflow-hidden rounded-xl border-2 shadow-lg ring-2">
          <CardHeader className="border-border/60 bg-primary/5 relative overflow-hidden border-b px-4 py-2 sm:px-5">
            <div className="relative flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="bg-card text-primary ring-primary/15 flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ring-1">
                    <Sparkles className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-primary mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                      <span className="bg-primary size-1.5 rounded-full" aria-hidden="true" />
                      Kitchen inspiration
                    </div>
                    <CardTitle className="text-foreground text-xl tracking-tight sm:text-2xl">
                      Temukan resep favoritmu
                    </CardTitle>
                    <p className="text-muted-foreground mt-1 max-w-xl text-sm leading-relaxed">
                      Jelajahi resep pilihan, lalu simpan yang ingin kamu masak minggu ini.
                    </p>
                  </div>
                </div>

                <div className="border-primary/15 bg-card/80 hidden shrink-0 items-center gap-2 rounded-xl border px-3 py-2 shadow-sm sm:flex">
                  <BookOpen className="text-primary size-4" aria-hidden="true" />
                  <div>
                    <p className="text-muted-foreground text-[9px] font-semibold tracking-wide uppercase">
                      Koleksi publik
                    </p>
                    <p className="text-foreground text-sm font-bold tabular-nums">
                      {loading ? "..." : `${items.length} resep`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative w-full sm:max-w-md">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari resep..."
                  aria-label="Cari resep publik"
                  className="border-primary/25 bg-card h-11 rounded-xl border-2 pl-10 text-sm shadow-sm"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {error ? (
              <div className="border-danger/20 bg-danger/5 text-danger m-4 rounded-lg border p-6 text-center">
                <p className="text-sm font-medium">{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    setCursor(null);
                    setCursorHistory([]);
                    setRefreshToken((value) => value + 1);
                  }}
                >
                  Coba lagi
                </Button>
              </div>
            ) : (
              <CollectionTable
                items={items}
                loading={loading}
                searching={Boolean(search)}
                savingId={savingId}
                onView={(recipe) => setViewRecipeId(recipe.id)}
                onSave={(recipe) => void handleSave(recipe)}
              />
            )}

            <div className="border-border/60 flex items-center justify-between gap-3 border-t px-3 py-2.5 sm:px-4">
              <span className="text-muted-foreground text-xs">
                {search ? `Hasil untuk “${search}”` : "Koleksi publik"}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Halaman sebelumnya"
                  title="Halaman sebelumnya"
                  className="max-sm:size-11 max-sm:px-0"
                  disabled={cursorHistory.length === 0 || loading}
                  onClick={handlePrevious}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Halaman berikutnya"
                  title="Halaman berikutnya"
                  className="max-sm:size-11 max-sm:px-0"
                  disabled={!pagination.hasMore || !pagination.cursor || loading}
                  onClick={handleNext}
                >
                  <span className="hidden sm:inline">Berikutnya</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <CollectionViewDialog
        open={Boolean(viewRecipeId)}
        onOpenChange={(open) => {
          if (!open) setViewRecipeId(null);
        }}
        recipeId={viewRecipeId}
        saving={Boolean(savingId)}
        onSave={(recipeId) => handleSave(recipeId)}
      />
    </div>
  );
}
