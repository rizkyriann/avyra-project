"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface AuditLog {
  id: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "IMPORT";
  entityType: "Food" | "FoodCategory";
  entityId: string;
  diff: Record<string, unknown> | null;
  createdAt: string;
  admin: {
    id: string;
    name: string | null;
    email: string;
  };
}

interface Pagination {
  nextCursor: string | null;
  hasMore: boolean;
}

const ACTION_BADGE: Record<AuditLog["action"], string> = {
  CREATE: "bg-success/10 text-success",
  UPDATE: "bg-warning/15 text-warning",
  DELETE: "bg-destructive/10 text-destructive",
  IMPORT: "bg-primary/10 text-primary",
};

const selectClass =
  "border-input bg-background focus:border-ring/60 h-8 w-full rounded-md border px-2.5 text-sm outline-none transition-colors";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function shortId(value: string) {
  return value.length > 10 ? `${value.slice(0, 10)}…` : value;
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3">
        <div className="bg-muted h-5 w-16 rounded-full" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-28 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-36 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-28 rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="bg-muted h-4 w-20 rounded" />
      </td>
    </tr>
  );
}

function EmptyState() {
  return (
    <tr>
      <td colSpan={5} className="px-4 py-12 text-center">
        <p className="font-semibold">No audit events found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          Try adjusting your filters or check back later.
        </p>
      </td>
    </tr>
  );
}

function DiffViewer({ diff }: { diff: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-primary hover:text-primary/80 text-xs font-semibold underline-offset-4 hover:underline"
      >
        {open ? "Hide" : "View"} changes
      </button>
      {open && (
        <pre className="bg-muted/60 mt-2 max-h-40 overflow-auto rounded-md p-2.5 text-[11px] leading-relaxed">
          {JSON.stringify(diff, null, 2)}
        </pre>
      )}
    </div>
  );
}

export function AdminAuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ nextCursor: null, hasMore: false });
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [adminId, setAdminId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadLogs() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ limit: "20" });
      if (action) params.set("action", action);
      if (entityType) params.set("entityType", entityType);
      if (adminId.trim()) params.set("adminId", adminId.trim());
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (cursor) params.set("cursor", cursor);

      try {
        const response = await fetch(`/api/v1/admin/audit-logs?${params.toString()}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message || "Audit log gagal dimuat.");
        if (!cancelled) {
          setLogs(payload.data ?? []);
          setPagination(payload.pagination ?? { nextCursor: null, hasMore: false });
        }
      } catch (loadError) {
        if (!cancelled)
          setError(loadError instanceof Error ? loadError.message : "Audit log gagal dimuat.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadLogs();
    return () => {
      cancelled = true;
    };
  }, [action, adminId, cursor, entityType, fromDate, toDate]);

  const hasFilters = Boolean(action || entityType || adminId.trim() || fromDate || toDate);

  function resetFilters() {
    setCursor(null);
    setCursorHistory([]);
  }

  function clearAllFilters() {
    setAction("");
    setEntityType("");
    setAdminId("");
    setFromDate("");
    setToDate("");
    resetFilters();
  }

  return (
    <AdminPageShell
      title="Audit log"
      description="Riwayat perubahan data admin, read-only dan dapat difilter."
      current="audit"
      actions={<AdminLogoutButton />}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="grid flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <select
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              resetFilters();
            }}
            className={selectClass}
            aria-label="Filter action"
          >
            <option value="">All actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="IMPORT">Import</option>
          </select>
          <select
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value);
              resetFilters();
            }}
            className={selectClass}
            aria-label="Filter entity"
          >
            <option value="">All entities</option>
            <option value="Food">Food</option>
            <option value="FoodCategory">Food category</option>
          </select>
          <Input
            value={adminId}
            onChange={(event) => {
              setAdminId(event.target.value);
              resetFilters();
            }}
            placeholder="Filter by admin ID"
            aria-label="Filter by admin ID"
            className="bg-background h-8 rounded-md text-sm"
          />
          <div className="relative">
            <label
              htmlFor="audit-from-date"
              className="text-muted-foreground bg-background pointer-events-none absolute -top-2 left-2 px-1 text-[10px]"
            >
              From
            </label>
            <Input
              id="audit-from-date"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value);
                resetFilters();
              }}
              aria-label="Filter from date"
              className="bg-background h-8 rounded-md text-sm"
            />
          </div>
          <div className="relative">
            <label
              htmlFor="audit-to-date"
              className="text-muted-foreground bg-background pointer-events-none absolute -top-2 left-2 px-1 text-[10px]"
            >
              To
            </label>
            <Input
              id="audit-to-date"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                resetFilters();
              }}
              aria-label="Filter to date"
              className="bg-background h-8 rounded-md text-sm"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={clearAllFilters}
          disabled={!hasFilters}
          className="text-muted-foreground hover:text-foreground shrink-0 text-sm underline-offset-4 transition-colors hover:underline disabled:pointer-events-none disabled:opacity-40"
        >
          Reset
        </button>
      </div>

      <Card size="sm" className="shadow-sm">
        <CardHeader className="border-border/60 flex flex-row items-center justify-between gap-3 border-b px-4 py-3">
          <CardTitle className="text-sm font-semibold">Admin mutations</CardTitle>
          <span className="text-muted-foreground text-xs">{logs.length} events</span>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <p className="border-destructive/30 bg-destructive/10 text-destructive mx-4 mt-4 rounded-lg border px-4 py-3 text-sm">
              {error}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border/60 text-muted-foreground border-b text-left text-[10px] font-semibold tracking-wider uppercase">
                  <th className="px-4 py-2">Action</th>
                  <th className="px-4 py-2">Entity</th>
                  <th className="px-4 py-2">Admin</th>
                  <th className="px-4 py-2">Timestamp</th>
                  <th className="px-4 py-2">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-border/60 divide-y">
                {loading ? (
                  Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
                ) : logs.length === 0 ? (
                  <EmptyState />
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${ACTION_BADGE[log.action]}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{log.entityType}</div>
                        <code className="text-muted-foreground text-[11px]">
                          {shortId(log.entityId)}
                        </code>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{log.admin.name || "Unnamed admin"}</div>
                        <div className="text-muted-foreground text-xs">{log.admin.email}</div>
                      </td>
                      <td className="text-muted-foreground px-4 py-2.5 whitespace-nowrap tabular-nums">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        {log.diff ? (
                          <DiffViewer diff={log.diff} />
                        ) : (
                          <span className="text-muted-foreground text-xs italic">No diff</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-border/60 flex items-center justify-between border-t px-4 py-2.5">
            <span className="text-muted-foreground text-xs">{logs.length} events</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={cursorHistory.length === 0 || loading}
                onClick={() => {
                  const previous = cursorHistory[cursorHistory.length - 1] ?? null;
                  setCursorHistory((history) => history.slice(0, -1));
                  setCursor(previous);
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
    </AdminPageShell>
  );
}
