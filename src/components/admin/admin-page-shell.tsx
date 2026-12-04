import Link from "next/link";

import { cn } from "@/lib/utils";

type AdminSection = "foods" | "categories" | "recipes" | "audit";

interface AdminPageShellProps {
  title: string;
  description: string;
  current: AdminSection;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const sections: Array<{ id: AdminSection; label: string; href: string }> = [
  { id: "foods", label: "Food database", href: "/admin/foods" },
  { id: "categories", label: "Categories", href: "/admin/categories" },
  { id: "recipes", label: "Recipes", href: "/admin/recipes" },
  { id: "audit", label: "Audit log", href: "/admin/audit-log" },
];

export function AdminPageShell({
  title,
  description,
  current,
  actions,
  children,
}: AdminPageShellProps) {
  return (
    <main className="bg-primary/10 min-h-screen px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        <header className="border-border/70 bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="text-primary text-[11px] font-bold tracking-[0.18em] uppercase">
                Admin console
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm leading-relaxed">
                {description}
              </p>
            </div>
            {actions && (
              <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:[&_[data-slot=button]]:min-h-0">
                {actions}
              </div>
            )}
          </div>

          <nav
            className="border-border/60 flex gap-1 overflow-x-auto border-t px-3 py-2 sm:px-5"
            aria-label="Admin navigation"
          >
            {sections.map((section) => {
              const active = section.id === current;

              return (
                <Link
                  key={section.id}
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <div className="space-y-5 max-sm:[&_[data-slot=button]]:min-h-0">{children}</div>
      </div>
    </main>
  );
}
