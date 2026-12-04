"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { Marketing3DLink } from "@/components/marketing-3d-link";

const navItems = [
  { name: "How it works", href: "/#how-it-works" },
  { name: "Family", href: "/#family" },
  { name: "Features", href: "/#features" },
  { name: "Product demo", href: "/demo" },
];

export function MarketingNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="border-border/70 bg-background/95 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-2 sm:px-4 lg:h-20 lg:px-10">
        <Link
          href="/"
          aria-label="Avyra home"
          className="focus-visible:ring-primary flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          onClick={() => setMenuOpen(false)}
        >
          <Image src="/avyra.svg" alt="Avyra" width={75} height={24} className="h-6 w-auto" />
        </Link>

        <ul className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => {
            const active = item.href === "/demo" && pathname === "/demo";
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`focus-visible:ring-primary rounded-md px-1 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <Marketing3DLink href="/dashboard" variant="success" size="md" showArrow>
              Start Tracking Free
            </Marketing3DLink>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="marketing-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="border-border bg-card text-foreground hover:bg-muted focus-visible:ring-primary flex size-11 cursor-pointer items-center justify-center rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none lg:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="marketing-mobile-menu"
          className="border-border bg-background border-t px-2 py-4 sm:px-4 lg:hidden"
        >
          <ul className="mx-auto max-w-7xl space-y-1">
            {navItems.map((item) => (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-foreground hover:bg-muted focus-visible:ring-primary flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-3 max-w-7xl">
            <Marketing3DLink
              href="/dashboard"
              variant="success"
              size="lg"
              showArrow
              fullWidth
              onPress={() => setMenuOpen(false)}
            >
              Start Tracking Free
            </Marketing3DLink>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
