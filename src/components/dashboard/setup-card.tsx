"use client";

import { useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Sparkles,
  BookOpen,
  UtensilsCrossed,
  Users,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  Scale,
  Ruler,
  Weight,
  CalendarDays,
  Activity,
  UserRound,
  ChevronDown,
} from "lucide-react";
import { Button3D } from "react-3d-button";
import { toast } from "sonner";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getLatestValidBirthDate } from "@/lib/utils/date";

interface DashboardSetupCardProps {
  profileId: string;
  profile: {
    name: string;
    gender: string;
    birthDate: Date | null;
    heightCm: number | null;
    weightKg: number | null;
    activityLevel: string;
  };
  existingObjective: "LOSE" | "MAINTAIN" | "GAIN" | null;
}

const setupFormSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100, "Nama maksimal 100 karakter"),
  gender: z.enum(["MALE", "FEMALE"]),
  birthDate: z
    .string()
    .min(1, "Tanggal lahir wajib diisi")
    .refine((value) => value <= getLatestValidBirthDate(), "Usia minimal 1 tahun"),
  heightCm: z
    .string()
    .min(1, "Tinggi badan wajib diisi")
    .refine((v) => {
      const n = Number(v);
      return n >= 30 && n <= 250;
    }, "Tinggi badan tidak valid (30-250 cm)"),
  weightKg: z
    .string()
    .min(1, "Berat badan wajib diisi")
    .refine((v) => {
      const n = Number(v);
      return n >= 2 && n <= 300;
    }, "Berat badan tidak valid (2-300 kg)"),
  activityLevel: z.enum(["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"]),
  objective: z.enum(["LOSE", "MAINTAIN", "GAIN"]),
});

type SetupFormData = z.infer<typeof setupFormSchema>;

const FEATURES = [
  { icon: BookOpen, title: "Catat makanan lebih cepat", desc: "Pantau asupan harian tanpa ribet." },
  {
    icon: UtensilsCrossed,
    title: "Resep dan nutrisi",
    desc: "Buat resep kustom dengan hitungan otomatis.",
  },
  {
    icon: Users,
    title: "Profil keluarga",
    desc: "Kelola kebutuhan nutrisi dalam satu akun.",
  },
  {
    icon: Lightbulb,
    title: "Target yang personal",
    desc: "Dapatkan target sesuai aktivitas dan tujuanmu.",
  },
];

export function DashboardSetupCard({
  profileId,
  profile,
  existingObjective,
}: DashboardSetupCardProps) {
  const [isSaving, setIsSaving] = useState(false);

  const birthDateString = profile.birthDate
    ? new Date(profile.birthDate).toISOString().split("T")[0]
    : "";

  const defaultGender =
    profile.gender === "MALE" || profile.gender === "FEMALE" ? profile.gender : "MALE";

  const defaultActivityLevel = (
    ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"].includes(profile.activityLevel)
      ? profile.activityLevel
      : "MODERATE"
  ) as "SEDENTARY" | "LIGHT" | "MODERATE" | "ACTIVE" | "VERY_ACTIVE";

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
  } = useForm<SetupFormData>({
    resolver: zodResolver(setupFormSchema),
    defaultValues: {
      name: profile.name || "",
      gender: defaultGender,
      birthDate: birthDateString,
      heightCm: profile.heightCm ? String(profile.heightCm) : "",
      weightKg: profile.weightKg ? String(profile.weightKg) : "",
      activityLevel: defaultActivityLevel,
      objective: existingObjective || "MAINTAIN",
    },
  });

  const selectedObjective = useWatch({ control, name: "objective" });

  const onSubmit = async (data: SetupFormData) => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/v1/goals/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          name: data.name,
          gender: data.gender,
          birthDate: new Date(data.birthDate).toISOString(),
          heightCm: Number(data.heightCm),
          weightKg: Number(data.weightKg),
          activityLevel: data.activityLevel,
          objective: data.objective,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        const message =
          error?.error?.details?.[0]?.issue ?? error?.error?.message ?? error?.message;
        throw new Error(typeof message === "string" ? message : "Gagal menyimpan setup");
      }

      toast.success("Setup berhasil! Dashboard siap digunakan.");
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSaving(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<SetupFormData>) => {
    const firstError = Object.values(formErrors).find(
      (error) => typeof error?.message === "string",
    );
    const message = typeof firstError?.message === "string" ? firstError.message : null;
    toast.error(message ?? "Periksa kembali data profil Anda");
  };

  return (
    <Card className="border-muted g-card text-foreground ring-muted/50 w-full overflow-hidden rounded-xl border-2 p-0 shadow-lg ring-2">
      <div className="flex flex-col md:flex-row">
        {/* Left Section: App Overview */}
        <div className="bg-primary/5 relative overflow-hidden p-4 sm:p-5 md:flex md:w-2/5 md:flex-col md:p-6">
          <div
            aria-hidden="true"
            className="border-primary/10 pointer-events-none absolute -top-12 -right-10 size-32 rotate-12 rounded-[2rem] border-[14px]"
          />
          <div className="relative flex h-full flex-col">
            <div className="flex items-center justify-between gap-3">
              <div className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-2xl shadow-sm">
                <Sparkles className="size-5" aria-hidden="true" />
              </div>
              <span className="border-primary/15 bg-card/80 text-primary rounded-full border px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] uppercase">
                Welcome
              </span>
            </div>

            <div className="mt-5">
              <p className="text-primary mb-1 text-[10px] font-bold tracking-[0.14em] uppercase">
                Your nutrition companion
              </p>
              <h1 className="text-foreground max-w-sm text-2xl leading-tight font-bold tracking-tight md:text-[2rem]">
                Selamat datang di Avyra
              </h1>
              <p className="text-muted-foreground mt-1 mb-1 max-w-md text-sm leading-relaxed">
                Siapkan fondasi nutrisimu dalam beberapa langkah. Setelah ini, Avyra akan membantu
                memantau makanan, resep, dan target harianmu.
              </p>
            </div>

            <div className="border-primary/15 bg-card/70 mt-5 rounded-2xl border p-2.5 shadow-sm md:mt-auto">
              <ul className="grid gap-0.5 sm:grid-cols-2 md:grid-cols-1">
                {FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <li
                      key={feature.title}
                      className="border-primary/10 bg-background/70 flex items-start gap-1.5 rounded-xl border px-2.5 py-2"
                    >
                      <span className="bg-primary/10 text-primary mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="text-foreground block text-sm leading-tight font-semibold">
                          {feature.title}
                        </span>
                        <span className="text-muted-foreground mt-0.5 block text-xs leading-snug">
                          {feature.desc}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Section: Form */}
        <CardContent className="bg-card p-0 md:w-3/5">
          <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-3 p-3 sm:p-4">
            {/* Grid: 2 kolom × 3 baris */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Row 1, Col 1: Nama */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="name"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Nama Lengkap
                </Label>
                <div className="relative">
                  <UserRound
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Masukkan nama"
                    {...register("name")}
                    aria-invalid={!!errors.name}
                    className="border-border bg-background text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full rounded-lg border pr-3 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  />
                </div>
                {errors.name && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.name.message}
                  </p>
                )}
              </div>

              {/* Row 1, Col 2: Birth Date */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="birthDate"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Tanggal Lahir
                </Label>
                <div className="relative">
                  <CalendarDays
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <Input
                    id="birthDate"
                    type="date"
                    max={getLatestValidBirthDate()}
                    {...register("birthDate")}
                    aria-invalid={!!errors.birthDate}
                    className="border-border bg-background text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full rounded-lg border pr-3 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  />
                </div>
                {errors.birthDate && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.birthDate.message}
                  </p>
                )}
              </div>

              {/* Row 2, Col 1: Gender */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="gender"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Jenis Kelamin
                </Label>
                <div className="relative">
                  <Users
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <select
                    id="gender"
                    {...register("gender")}
                    className="border-border bg-background text-foreground focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full cursor-pointer appearance-none rounded-lg border pr-9 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  >
                    <option value="MALE">Laki-laki</option>
                    <option value="FEMALE">Perempuan</option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
                  />
                </div>
                {errors.gender && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.gender.message}
                  </p>
                )}
              </div>

              {/* Row 2, Col 2: Height */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="heightCm"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Tinggi (cm)
                </Label>
                <div className="relative">
                  <Ruler
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <Input
                    id="heightCm"
                    type="number"
                    placeholder="170"
                    {...register("heightCm")}
                    aria-invalid={!!errors.heightCm}
                    className="border-border bg-background text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full rounded-lg border pr-3 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  />
                </div>
                {errors.heightCm && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.heightCm.message}
                  </p>
                )}
              </div>

              {/* Row 3, Col 1: Weight */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="weightKg"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Berat (kg)
                </Label>
                <div className="relative">
                  <Weight
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <Input
                    id="weightKg"
                    type="number"
                    placeholder="65"
                    {...register("weightKg")}
                    aria-invalid={!!errors.weightKg}
                    className="border-border bg-background text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full rounded-lg border pr-3 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  />
                </div>
                {errors.weightKg && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.weightKg.message}
                  </p>
                )}
              </div>

              {/* Row 3, Col 2: Activity Level */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="activityLevel"
                  className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
                >
                  Tingkat Aktivitas
                </Label>
                <div className="relative">
                  <Activity
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
                  />
                  <select
                    id="activityLevel"
                    {...register("activityLevel")}
                    className="border-border bg-background text-foreground focus-visible:border-primary focus-visible:ring-primary/30 h-11 w-full cursor-pointer appearance-none rounded-lg border pr-9 pl-8 text-sm transition-colors outline-none focus-visible:ring-2"
                  >
                    <option value="SEDENTARY">Sedentary (Jarang berolahraga)</option>
                    <option value="LIGHT">Light (Olahraga ringan 1-3 hari/minggu)</option>
                    <option value="MODERATE">Moderate (Olahraga sedang 3-5 hari/minggu)</option>
                    <option value="ACTIVE">Active (Olahraga berat 6-7 hari/minggu)</option>
                    <option value="VERY_ACTIVE">Very Active (Pekerjaan fisik berat)</option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
                  />
                </div>
                {errors.activityLevel && (
                  <p role="alert" className="text-danger text-xs">
                    {errors.activityLevel.message}
                  </p>
                )}
              </div>
            </div>

            {/* Objective Section - Separate */}
            <div className="space-y-2 border-t pt-3">
              <Label className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Apa Tujuanmu?
              </Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {/* LOSE */}
                <label className="cursor-pointer">
                  <input type="radio" value="LOSE" {...register("objective")} className="sr-only" />
                  <div
                    className={cn(
                      "focus-within:ring-ring/40 relative flex h-full min-h-[124px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center transition-colors focus-within:ring-2",
                      selectedObjective === "LOSE"
                        ? "border-primary bg-primary/5"
                        : "border-border bg-background hover:bg-muted/30",
                    )}
                  >
                    <div className="border-border bg-muted text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border">
                      <TrendingDown className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-sm leading-tight font-semibold",
                          selectedObjective === "LOSE" ? "text-primary" : "text-foreground",
                        )}
                      >
                        Lose weight
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs leading-tight">
                        Sustainable deficit for health
                      </p>
                    </div>
                  </div>
                </label>

                {/* MAINTAIN */}
                <label className="cursor-pointer">
                  <input
                    type="radio"
                    value="MAINTAIN"
                    {...register("objective")}
                    className="sr-only"
                  />
                  <div
                    className={cn(
                      "focus-within:ring-ring/40 relative flex h-full min-h-[124px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center transition-colors focus-within:ring-2",
                      selectedObjective === "MAINTAIN"
                        ? "border-primary bg-primary/5"
                        : "border-border bg-background hover:bg-muted/30",
                    )}
                  >
                    <div className="border-border bg-muted text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border">
                      <Scale className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-foreground text-sm leading-tight font-semibold">
                        Maintain weight
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs leading-tight">
                        Perfect balance for longevity
                      </p>
                    </div>
                  </div>
                </label>

                {/* GAIN */}
                <label className="cursor-pointer">
                  <input type="radio" value="GAIN" {...register("objective")} className="sr-only" />
                  <div
                    className={cn(
                      "focus-within:ring-ring/40 relative flex h-full min-h-[124px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center transition-colors focus-within:ring-2",
                      selectedObjective === "GAIN"
                        ? "border-primary bg-primary/5"
                        : "border-border bg-background hover:bg-muted/30",
                    )}
                  >
                    <div className="border-border bg-muted text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border">
                      <TrendingUp className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-foreground text-sm leading-tight font-semibold">
                        Gain weight
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs leading-tight">
                        Muscle focus & surplus
                      </p>
                    </div>
                  </div>
                </label>
              </div>
              {errors.objective && (
                <p role="alert" className="text-danger text-xs">
                  {errors.objective.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-3">
              <Button3D
                type="success"
                size="lg"
                rounded="lg"
                className="min-w-[200px]"
                disabled={isSaving}
              >
                <Sparkles className="h-5 w-5" />
                {isSaving ? "Menyimpan..." : "Suggest & Save Goal"}
              </Button3D>
            </div>
          </form>
        </CardContent>
      </div>
    </Card>
  );
}
