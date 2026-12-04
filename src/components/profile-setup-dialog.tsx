"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Circle, Sparkles, Target, UserRound, X } from "lucide-react";
import { Button3D } from "react-3d-button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ProfileSetupDialogProps {
  profileId: string;
  profileName: string;
  profileComplete: boolean;
  hasGoal: boolean;
  disabled?: boolean;
}

function dismissedKey(profileId: string) {
  return `nutrilog-profile-setup-dismissed-${profileId}`;
}

interface SetupStepProps {
  href: string;
  title: string;
  description: string;
  done: boolean;
  icon: React.ReactNode;
}

function SetupStep({ href, title, description, done, icon }: SetupStepProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg border p-2.5 transition-all duration-200",
        done
          ? "border-primary/25 bg-primary/5 hover:border-primary/40 hover:bg-primary/10"
          : "border-border bg-card hover:border-warning/40 hover:bg-warning/5",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
          done ? "bg-primary/10 text-primary" : "bg-warning/10 text-warning",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-foreground block text-sm font-semibold">{title}</span>
        <span className="text-muted-foreground mt-0.5 block text-xs leading-snug">
          {description}
        </span>
      </span>
      {done ? (
        <span className="bg-primary/10 text-primary flex size-5 shrink-0 items-center justify-center rounded-full">
          <Check className="size-3" aria-hidden="true" />
          <span className="sr-only">Selesai</span>
        </span>
      ) : (
        <span className="text-warning flex size-5 shrink-0 items-center justify-center">
          <Circle className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Belum selesai</span>
        </span>
      )}
    </Link>
  );
}

export function ProfileSetupDialog({
  profileId,
  profileName,
  profileComplete,
  hasGoal,
  disabled = false,
}: ProfileSetupDialogProps) {
  const [closedProfileId, setClosedProfileId] = useState<string | null>(null);
  const pathname = usePathname();

  const needsSetup = !profileComplete || !hasGoal;
  // Don't cover the page the user is being guided to fill in.
  const isSetupPage = pathname === "/profiles" || pathname === "/settings/goals";

  function wasDismissed() {
    try {
      return sessionStorage.getItem(dismissedKey(profileId)) === "1";
    } catch {
      return false;
    }
  }

  // Derive visibility from the current route and profile instead of setting
  // state synchronously from an effect.
  const open =
    !disabled && needsSetup && !isSetupPage && closedProfileId !== profileId && !wasDismissed();

  function close() {
    setClosedProfileId(profileId);
  }

  function dismiss() {
    try {
      sessionStorage.setItem(dismissedKey(profileId), "1");
    } catch {
      // ignore
    }
    close();
  }

  const primaryHref = !profileComplete ? "/profiles" : "/settings/goals";
  const primaryLabel = !profileComplete ? "Lengkapi data profil" : "Atur nutrition goal";

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      {/*
        NOTE: DialogContent from ui/dialog uses `display: grid` with a single
        auto-sized column. That column can grow to the max-content width of its
        children and, combined with overflow-hidden, clip the right side of the
        dialog. We override display to `block` and cap the width/height to the
        viewport so nothing can be cut off.
      */}
      <DialogContent className="block max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-104 gap-0 overflow-y-auto rounded-2xl p-0 sm:rounded-2xl [&>button.absolute]:hidden">
        {/* Header */}
        <div className="relative w-full px-3 pt-3 pb-2 text-center">
          <button
            type="button"
            onClick={close}
            aria-label="Tutup dialog"
            className="text-muted-foreground hover:bg-muted hover:text-foreground absolute top-4 right-4 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          <span className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl">
            <Sparkles className="size-6" aria-hidden="true" />
          </span>
          <DialogHeader className="text-center">
            <DialogTitle className="text-foreground flex justify-center text-lg leading-snug font-bold tracking-tight">
              Lengkapi setup {profileName}
            </DialogTitle>
            <DialogDescription className="mx-auto mt-0 max-w-[34ch] text-sm leading-snug">
              Isi data profil dan atur nutrition goal supaya rekomendasi Avyra lebih akurat untukmu.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Setup steps */}
        <div className="flex w-full flex-col gap-2 px-6 pt-2 pb-3">
          <SetupStep
            href="/profiles"
            title="Data profil"
            description="Gender, tanggal lahir, tinggi & berat badan"
            done={profileComplete}
            icon={<UserRound className="size-4" aria-hidden="true" />}
          />
          <SetupStep
            href="/settings/goals"
            title="Nutrition goal"
            description="Target kalori & makronutrien harian"
            done={hasGoal}
            icon={<Target className="size-4" aria-hidden="true" />}
          />
        </div>

        {/* Footer */}
        <div className="border-border/60 bg-muted/20 flex w-full flex-col-reverse gap-2 border-t px-6 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <Button3D
            type="secondary"
            size="md"
            rounded="lg"
            onPress={dismiss}
            className="nutrilog-3d-button w-full sm:w-auto"
          >
            Nanti saja
          </Button3D>
          <Button3D
            type="success"
            size="md"
            rounded="lg"
            onPress={() => (window.location.href = primaryHref)}
            className="nutrilog-3d-button w-full sm:w-auto"
          >
            {primaryLabel}
          </Button3D>
        </div>
      </DialogContent>
    </Dialog>
  );
}
