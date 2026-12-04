"use client";

import { useState } from "react";
import { Activity, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const activityLevels = [
  {
    value: "SEDENTARY",
    label: "Sedentary",
    desc: "Pekerjaan meja, sedikit atau tanpa olahraga",
  },
  {
    value: "LIGHT",
    label: "Lightly Active",
    desc: "Olahraga ringan 1–3 hari seminggu",
  },
  {
    value: "MODERATE",
    label: "Moderately Active",
    desc: "Olahraga intens 3–5 hari seminggu",
  },
  {
    value: "ACTIVE",
    label: "Active",
    desc: "Olahraga berat 6–7 hari seminggu",
  },
  {
    value: "VERY_ACTIVE",
    label: "Very Active",
    desc: "Pekerjaan fisik berat atau atlet profesional",
  },
];

interface Profile {
  id: string;
  name: string;
  activityLevel: string;
}

interface ActivityLevelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile | null;
  onSelect: (value: string) => void;
}

export default function ActivityLevelDialog({
  open,
  onOpenChange,
  profile,
  onSelect,
}: ActivityLevelDialogProps) {
  const [selectedLevel, setSelectedLevel] = useState<string | undefined>(profile?.activityLevel);
  const [prevOpen, setPrevOpen] = useState(open);

  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setSelectedLevel(profile?.activityLevel ?? undefined);
  }

  const handleSelect = (value: string) => {
    setSelectedLevel(value);
  };

  const handleSave = () => {
    if (selectedLevel) onSelect(selectedLevel);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-hidden rounded-xl p-0 sm:max-w-md [&>button.absolute]:hidden">
        {/* Header */}
        <div className="border-border bg-card flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="bg-primary/10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <Activity className="text-primary h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-foreground truncate text-base leading-tight font-semibold">
                Tingkat aktivitas
              </h2>
              <p className="text-muted-foreground truncate text-xs">
                Intensitas harian {profile?.name}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup dialog"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Options */}
        <div className="space-y-1.5 overflow-y-auto p-3">
          {activityLevels.map((activity) => {
            const selected = selectedLevel === activity.value;

            return (
              <button
                key={activity.value}
                type="button"
                aria-pressed={selected}
                onClick={() => handleSelect(activity.value)}
                className={cn(
                  "bg-card flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-200",
                  selected
                    ? "border-primary bg-primary/10 shadow-sm"
                    : "border-border hover:border-primary/40 hover:bg-muted/50",
                )}
              >
                <div className="min-w-0">
                  <p className={cn("text-sm font-semibold", selected && "text-primary")}>
                    {activity.label}
                  </p>
                  <p className="text-muted-foreground mt-0.5 truncate text-xs leading-snug">
                    {activity.desc}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background",
                  )}
                >
                  {selected && <Check className="size-3" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="bg-muted/20 flex items-center justify-end gap-2 border-t border-border px-4 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-11 px-4 text-sm font-medium"
          >
            Batal
          </Button>
          <Button type="button" onClick={handleSave} className="h-11 px-5 text-sm font-semibold shadow-sm">
            Simpan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
