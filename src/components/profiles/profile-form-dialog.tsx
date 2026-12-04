"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Activity, CalendarDays, Ruler, Save, Scale, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, getInitials } from "@/lib/utils";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { z } from "zod";
import { genderSchema } from "@/lib/schemas/profile";
import { getLatestValidBirthDate } from "@/lib/utils/date";

const profileFormSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100, "Nama maksimal 100 karakter"),
  gender: genderSchema,
  birthDate: z
    .string()
    .optional()
    .refine((value) => !value || value <= getLatestValidBirthDate(), "Usia minimal 1 tahun"),
  heightCm: z
    .string()
    .optional()
    .refine(
      (value) => !value || (Number(value) >= 30 && Number(value) <= 250),
      "Tinggi badan tidak valid (30-250 cm)",
    ),
  weightKg: z
    .string()
    .optional()
    .refine(
      (value) => !value || (Number(value) >= 2 && Number(value) <= 300),
      "Berat badan tidak valid (2-300 kg)",
    ),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

interface Profile {
  id: string;
  name: string;
  photoUrl: string | null;
  gender: string;
  birthDate: Date | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string;
  isSelf: boolean;
}

interface ProfileFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile | null;
  onProfileUpdated: (profile: Profile) => void;
}

const selectClass = cn(
  "flex h-11 w-full rounded-lg border border-border bg-background px-3 text-sm transition-colors",
  "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

export default function ProfileFormDialog({
  open,
  onOpenChange,
  profile,
  onProfileUpdated,
}: ProfileFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: profile?.name || "",
      gender: (profile?.gender as ProfileFormValues["gender"]) || "UNSPECIFIED",
      birthDate: profile?.birthDate ? new Date(profile.birthDate).toISOString().split("T")[0] : "",
      heightCm: profile?.heightCm ? String(profile.heightCm) : "",
      weightKg: profile?.weightKg ? String(profile.weightKg) : "",
    },
  });

  const nameValue = useWatch({ control, name: "name" });

  useEffect(() => {
    if (!open) return;

    reset({
      name: profile?.name || "",
      gender: (profile?.gender as ProfileFormValues["gender"]) || "UNSPECIFIED",
      birthDate: profile?.birthDate ? new Date(profile.birthDate).toISOString().split("T")[0] : "",
      heightCm: profile?.heightCm ? String(profile.heightCm) : "",
      weightKg: profile?.weightKg ? String(profile.weightKg) : "",
    });
  }, [open, profile, reset]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      setIsLoading(true);

      const method = profile ? "PATCH" : "POST";
      const endpoint = profile ? `/api/v1/profiles/${profile.id}` : "/api/v1/profiles";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          gender: data.gender,
          birthDate: data.birthDate ? new Date(data.birthDate) : null,
          heightCm: data.heightCm ? parseFloat(data.heightCm) : null,
          weightKg: data.weightKg ? parseFloat(data.weightKg) : null,
        }),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => null);
        const message =
          error?.error?.details?.[0]?.issue ?? error?.error?.message ?? error?.message;
        throw new Error(typeof message === "string" ? message : "Gagal menyimpan profil");
      }

      const savedProfile = await res.json();
      onProfileUpdated(savedProfile);
      toast.success(profile ? "Profil berhasil diperbarui" : "Profil berhasil dibuat");
      onOpenChange(false);
      reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsLoading(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<ProfileFormValues>) => {
    const firstError = Object.values(formErrors).find(
      (error) => typeof error?.message === "string",
    );
    const message = typeof firstError?.message === "string" ? firstError.message : null;
    toast.error(message ?? "Periksa kembali data profil Anda");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[calc(100dvh-1rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl p-0 max-sm:w-[calc(100vw-1rem)] sm:max-h-[min(760px,calc(100dvh-2rem))] sm:max-w-xl [&>button.absolute]:hidden">
        <div className="border-border bg-card flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm"
              aria-hidden="true"
            >
              {getInitials(nameValue || "Profil")}
            </div>
            <div className="min-w-0">
              <p className="text-primary text-[10px] font-bold tracking-[0.14em] uppercase">
                {profile ? "Profil tersimpan" : "Profil baru"}
              </p>
              <h2 className="text-foreground truncate text-base leading-tight font-semibold">
                {profile ? "Edit profil" : "Buat profil keluarga"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup dialog"
            className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form
          id="profile-form"
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="min-h-0 space-y-3 overflow-y-auto p-3.5 sm:p-5"
        >
          <section className="border-primary/20 bg-primary/[0.06] rounded-xl border p-3.5">
            <div className="flex items-start gap-2.5">
              <div className="bg-primary/15 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                <UserRound className="size-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-foreground text-sm font-semibold">Identitas profil</h3>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Avatar akan dibuat otomatis dari inisial nama.
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor="name" className="text-xs font-semibold">
                Nama lengkap <span className="text-danger">*</span>
              </Label>
              <Input
                id="name"
                placeholder="Contoh: Emma Putri"
                autoFocus
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
                disabled={isLoading}
                className="border-primary/25 bg-background h-11 shadow-sm"
              />
              {errors.name && (
                <p role="alert" className="text-danger text-xs">
                  {errors.name.message}
                </p>
              )}
            </div>
          </section>

          <fieldset className="border-border rounded-xl border p-3.5">
            <legend className="text-foreground px-1 text-sm font-semibold">Data dasar</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gender" className="flex items-center gap-1.5 text-xs font-semibold">
                  <UserRound className="text-muted-foreground size-3.5" aria-hidden="true" />
                  Gender
                </Label>
                <select
                  id="gender"
                  {...register("gender")}
                  disabled={isLoading}
                  className={selectClass}
                >
                  <option value="UNSPECIFIED">Tidak disebutkan</option>
                  <option value="MALE">Laki-laki</option>
                  <option value="FEMALE">Perempuan</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="birthDate"
                  className="flex items-center gap-1.5 text-xs font-semibold"
                >
                  <CalendarDays className="text-muted-foreground size-3.5" aria-hidden="true" />
                  Tanggal lahir
                </Label>
                <Input
                  id="birthDate"
                  type="date"
                  max={getLatestValidBirthDate()}
                  {...register("birthDate")}
                  disabled={isLoading}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="heightCm"
                  className="flex items-center gap-1.5 text-xs font-semibold"
                >
                  <Ruler className="text-muted-foreground size-3.5" aria-hidden="true" />
                  Tinggi <span className="text-muted-foreground font-normal">(cm)</span>
                </Label>
                <Input
                  id="heightCm"
                  type="number"
                  placeholder="165"
                  min="30"
                  max="250"
                  step="any"
                  aria-invalid={Boolean(errors.heightCm)}
                  {...register("heightCm")}
                  disabled={isLoading}
                  className="h-11"
                />
                {errors.heightCm && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.heightCm.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="weightKg"
                  className="flex items-center gap-1.5 text-xs font-semibold"
                >
                  <Scale className="text-muted-foreground size-3.5" aria-hidden="true" />
                  Berat <span className="text-muted-foreground font-normal">(kg)</span>
                </Label>
                <Input
                  id="weightKg"
                  type="number"
                  placeholder="60"
                  min="2"
                  max="300"
                  step="any"
                  aria-invalid={Boolean(errors.weightKg)}
                  {...register("weightKg")}
                  disabled={isLoading}
                  className="h-11"
                />
                {errors.weightKg && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.weightKg.message}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <div className="text-muted-foreground flex items-start gap-2 px-1 text-[11px] leading-relaxed">
            <Activity className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Lengkapi data dasar agar rekomendasi nutrisi lebih sesuai.
          </div>
        </form>

        <div className="bg-muted/20 border-border flex gap-2 border-t px-3 py-2.5 sm:justify-end sm:px-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="h-11 flex-1 px-4 text-sm font-medium sm:flex-none"
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="profile-form"
            disabled={isLoading}
            className="h-11 flex-1 gap-1.5 px-4 text-sm font-semibold shadow-sm sm:flex-none"
          >
            <Save className="size-4" aria-hidden="true" />
            {isLoading ? "Menyimpan..." : profile ? "Perbarui" : "Simpan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
