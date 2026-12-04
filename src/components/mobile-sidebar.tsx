"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Compass,
  LayoutDashboard,
  Target,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import { cn, getInitials } from "@/lib/utils";

interface MobileSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeProfile: {
    name: string;
    isSelf: boolean;
    photoUrl: string | null;
  };
  profileComplete: boolean;
}

const navItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Calendar",
    href: "/calendar-new",
    icon: CalendarDays,
  },
  {
    label: "Explore",
    href: "/explore",
    icon: Compass,
  },
  {
    label: "Recipes",
    href: "/recipes",
    icon: BookOpen,
  },
  {
    label: "Profiles",
    href: "/profiles",
    icon: User,
  },
  {
    label: "Goals",
    href: "/settings/goals",
    icon: Target,
  },
];

export function MobileSidebar({
  open,
  onOpenChange,
  activeProfile,
  profileComplete,
}: MobileSidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    return pathname.startsWith(href);
  };

  const handleNavClick = () => {
    onOpenChange(false);
  };

  const showSetupToast = () => {
    toast.info("Lengkapi data profil melalui setup card di Dashboard.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="border-muted bg-card animate-in slide-in-from-left ring-muted/50 data-[state=open]:slide-in-from-left fixed top-0 left-0 z-[70] flex h-dvh w-64 max-w-[calc(100vw-1rem)] !translate-x-0 !translate-y-0 flex-col gap-0 rounded-none rounded-tr-2xl rounded-br-2xl border-2 p-0 shadow-lg ring-2 duration-300 ease-out motion-reduce:animate-none lg:hidden [&>button:last-child]:hidden"
        aria-describedby={undefined}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-3">
          <Link href="/" aria-label="Go to Avyra homepage" className="rounded-lg">
            <Image src="/avyra.svg" alt="Avyra" width={100} height={32} className="h-8 w-auto" />
          </Link>
          <DialogClose
            className="text-muted-foreground hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors max-sm:size-11"
            aria-label="Close menu"
          >
            <X className="size-5" aria-hidden="true" />
          </DialogClose>
        </div>

        {/* Separator */}
        <div className="bg-primary/20 mx-4 h-px" />

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Main navigation">
          <p className="text-muted-foreground mb-2 px-3 text-[10px] font-bold tracking-[0.14em] uppercase">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const locked = !profileComplete && item.href !== "/dashboard";
            const itemClassName = cn(
              "flex items-center gap-3 rounded-lg px-3 py-[14px] text-left transition-colors",
              locked
                ? "text-muted-foreground/50 cursor-not-allowed opacity-60"
                : active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground hover:bg-muted/60",
            );
            const itemContent = (
              <>
                <Icon className="size-4.5 shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium">{item.label}</span>
              </>
            );

            return locked ? (
              <button
                key={item.href}
                type="button"
                aria-disabled="true"
                title="Lengkapi data profil di Dashboard terlebih dahulu"
                onClick={showSetupToast}
                className={cn(itemClassName, "w-full")}
              >
                {itemContent}
              </button>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleNavClick}
                className={itemClassName}
              >
                {itemContent}
              </Link>
            );
          })}
        </nav>

        {/* Active Profile */}
        <div className="border-border/70 border-t p-3">
          {profileComplete ? (
            <Link
              href="/profiles"
              onClick={handleNavClick}
              className="border-primary/20 bg-primary/5 hover:bg-primary/10 flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors"
            >
              <span className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold">
                {getInitials(activeProfile.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-primary block text-[10px] font-bold tracking-[0.08em] uppercase">
                  Active profile
                </span>
                <span className="text-foreground mt-0.5 block truncate text-sm font-semibold">
                  {activeProfile.name}
                </span>
                <span className="text-muted-foreground block text-[10px]">
                  {activeProfile.isSelf ? "Your profile" : "Family profile"}
                </span>
              </span>
              <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              aria-disabled="true"
              title="Lengkapi data profil di Dashboard terlebih dahulu"
              onClick={showSetupToast}
              className="border-border bg-muted/30 text-muted-foreground/60 flex w-full cursor-not-allowed items-center gap-2.5 rounded-xl border p-2.5 text-left opacity-70"
            >
              <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold">
                {getInitials(activeProfile.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold tracking-[0.08em] uppercase">
                  Active profile
                </span>
                <span className="mt-0.5 block truncate text-sm font-semibold">
                  {activeProfile.name}
                </span>
                <span className="block text-[10px]">
                  {activeProfile.isSelf ? "Your profile" : "Family profile"}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
