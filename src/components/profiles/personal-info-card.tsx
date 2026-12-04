"use client";

import * as React from "react";
import {
  Activity,
  Calendar,
  ChevronDown,
  Pencil,
  Ruler,
  Save,
  Scale,
  Trash2,
  User,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getLatestValidBirthDate } from "@/lib/utils/date";
import { toast } from "sonner";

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

interface PersonalInfoCardProps {
  profile: Profile;
  profilesCount: number;
  onDelete: () => void;
  onActivityClick: () => void;
  onProfileUpdated: (profile: Profile) => void;
}

interface Draft {
  name: string;
  gender: string;
  birthDate: string;
  heightCm: string;
  weightKg: string;
  activityLevel: string;
}

type IconType = React.ComponentType<{ className?: string }>;

const genderOptions = [
  { value: "UNSPECIFIED", label: "Tidak disebutkan" },
  { value: "MALE", label: "Laki-laki" },
  { value: "FEMALE", label: "Perempuan" },
];

const activityOptions = [
  { value: "SEDENTARY", label: "Sedentary" },
  { value: "LIGHT", label: "Lightly active" },
  { value: "MODERATE", label: "Moderately active" },
  { value: "ACTIVE", label: "Active" },
  { value: "VERY_ACTIVE", label: "Very active" },
];

function genderLabel(gender: string) {
  if (gender === "MALE") return "Laki-laki";
  if (gender === "FEMALE") return "Perempuan";
  return "";
}

function activityLabel(activityLevel: string) {
  const labels: Record<string, string> = {
    SEDENTARY: "Sedentary",
    LIGHT: "Lightly active",
    MODERATE: "Moderately active",
    ACTIVE: "Active",
    VERY_ACTIVE: "Very active",
  };

  return labels[activityLevel] ?? "";
}

function formatDate(date: Date | null) {
  if (!date) return "";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

function toDraft(profile: Profile): Draft {
  return {
    name: profile.name,
    gender: profile.gender || "UNSPECIFIED",
    birthDate: profile.birthDate ? new Date(profile.birthDate).toISOString().split("T")[0] : "",
    heightCm: profile.heightCm != null ? String(profile.heightCm) : "",
    weightKg: profile.weightKg != null ? String(profile.weightKg) : "",
    activityLevel: profile.activityLevel,
  };
}

function InfoField({
  id,
  icon: Icon,
  label,
  editable,
  displayValue,
  placeholder,
  type,
  min,
  max,
  step,
  value,
  onChange,
  options,
  isSaving,
}: {
  id: string;
  icon: IconType;
  label: string;
  editable: boolean;
  displayValue: string;
  placeholder: string;
  type?: "text" | "date" | "number";
  min?: string;
  max?: string;
  step?: string;
  value?: string;
  onChange?: (value: string) => void;
  options?: { value: string; label: string }[];
  isSaving: boolean;
}) {
  const isSelect = Boolean(options);
  const isEditableControl = editable && (isSelect || type);

  const fieldClass = cn(
    "border-border bg-background text-foreground placeholder:text-muted-foreground/60 h-11 w-full rounded-lg border text-sm transition-colors",
    isSelect ? "cursor-pointer appearance-none pr-9 pl-8" : "pl-8 pr-3",
    editable
      ? "outline-none focus-visible:border-primary focus-visible:ring-primary/30 focus-visible:ring-2"
      : "",
  );

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-muted-foreground text-[11px] font-semibold uppercase">
        {label}
      </Label>

      <div className="relative">
        <Icon
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
        />

        {isEditableControl ? (
          isSelect ? (
            <>
              <select
                id={id}
                name={id}
                value={value}
                disabled={isSaving}
                onChange={(e) => onChange?.(e.target.value)}
                className={fieldClass}
              >
                {options!.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
              />
            </>
          ) : (
            <input
              id={id}
              name={id}
              type={type}
              value={value}
              placeholder={placeholder}
              min={min}
              max={max}
              step={step}
              disabled={isSaving}
              onChange={(e) => onChange?.(e.target.value)}
              className={cn(fieldClass, type === "date" && "cursor-pointer")}
            />
          )
        ) : (
          <div
            className={cn(fieldClass, "flex items-center")}
            title={displayValue || placeholder}
            aria-label={`${label}: ${displayValue || "Belum diisi"}`}
          >
            <span className={cn("truncate", !displayValue && "text-muted-foreground/60")}>
              {displayValue || placeholder}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PersonalInfoCard({
  profile,
  profilesCount,
  onDelete,
  onProfileUpdated,
}: PersonalInfoCardProps) {
  const initialProfileComplete =
    profile.gender !== "UNSPECIFIED" &&
    profile.birthDate !== null &&
    profile.heightCm !== null &&
    profile.weightKg !== null;
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [hasSavedProfile, setHasSavedProfile] = React.useState(initialProfileComplete);
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(profile));

  const setField = (field: keyof Draft, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleStartEdit = () => {
    setDraft(toDraft(profile));
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(toDraft(profile));
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!draft.name.trim()) {
      toast.error("Nama wajib diisi");
      return;
    }

    if (draft.birthDate && draft.birthDate > getLatestValidBirthDate()) {
      toast.error("Usia minimal 1 tahun");
      return;
    }

    const height = draft.heightCm ? Number(draft.heightCm) : null;
    if (height !== null && (!Number.isFinite(height) || height < 30 || height > 250)) {
      toast.error("Tinggi badan tidak valid (30-250 cm)");
      return;
    }

    const weight = draft.weightKg ? Number(draft.weightKg) : null;
    if (weight !== null && (!Number.isFinite(weight) || weight < 2 || weight > 300)) {
      toast.error("Berat badan tidak valid (2-300 kg)");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/v1/profiles/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          gender: draft.gender,
          birthDate: draft.birthDate ? new Date(draft.birthDate) : null,
          heightCm: draft.heightCm ? parseFloat(draft.heightCm) : null,
          weightKg: draft.weightKg ? parseFloat(draft.weightKg) : null,
          activityLevel: draft.activityLevel,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        const message =
          error?.error?.details?.[0]?.issue ?? error?.error?.message ?? error?.message;
        throw new Error(typeof message === "string" ? message : "Gagal menyimpan profil");
      }

      const updatedProfile = await response.json();
      onProfileUpdated(updatedProfile);
      setHasSavedProfile(true);
      setIsEditing(false);
      toast.success("Informasi pribadi berhasil diperbarui");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card
      data-tour="profile-card"
      data-tour-profile-saved={hasSavedProfile}
      className="border-muted bg-card text-foreground ring-muted/50 h-full gap-0 overflow-hidden rounded-xl border-2 py-0 shadow-lg ring-2"
    >
      <CardHeader className="border-primary bg-primary text-primary-foreground flex flex-col gap-2 rounded-t-xl border-b-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center gap-2">
          <span className="border-accent bg-accent text-accent-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_var(--secondary)]">
            <UserRound className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-primary-foreground text-[13px] font-bold tracking-[0.08em] uppercase">
              Informasi pribadi
            </CardTitle>
            <CardDescription className="text-primary-foreground/80 mt-0.5 text-[11px] leading-tight">
              Data dasar untuk perhitungan kebutuhan nutrisi.
            </CardDescription>
          </div>
        </div>
        <span className="border-primary/30 bg-primary-foreground/15 text-primary-foreground inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold tracking-[0.08em] uppercase">
          <span className="bg-success size-1.5 rounded-full" aria-hidden="true" />
          Profil aktif
        </span>
      </CardHeader>

      <CardContent className="bg-card p-3 sm:p-4">
        <div className="border-border/70 mb-3 flex flex-col gap-2 border-b pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-muted-foreground text-[10px] font-bold tracking-[0.08em] uppercase">
              Kelola profil
            </p>
            <p className="text-foreground mt-0.5 text-sm font-semibold">{profile.name}</p>
          </div>

          {isEditing ? (
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="min-h-11 flex-1 gap-1.5 sm:flex-none"
              >
                <X className="size-3.5" aria-hidden="true" />
                Batal
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                data-tour="profile-save"
                className="min-h-11 flex-1 gap-1.5 sm:flex-none"
              >
                <Save className="size-3.5" aria-hidden="true" />
                {isSaving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={handleStartEdit}
                data-tour="profile-edit"
                className="min-h-11 flex-1 gap-1.5 sm:flex-none"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit profil
              </Button>
              {profilesCount > 1 && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={onDelete}
                  className="min-h-11 flex-1 gap-1.5 sm:flex-none"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Hapus
                </Button>
              )}
            </div>
          )}
        </div>

        {isEditing && (
          <div className="border-primary/30 bg-primary/5 text-primary mb-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium">
            <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
            Mode edit aktif — ubah data lalu klik Simpan.
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <InfoField
            id="profile-name"
            icon={User}
            label="Nama lengkap"
            editable={isEditing}
            displayValue={profile.name}
            placeholder="Masukkan nama"
            type="text"
            value={draft.name}
            onChange={(value) => setField("name", value)}
            isSaving={isSaving}
          />
          <InfoField
            id="profile-birth-date"
            icon={Calendar}
            label="Tanggal lahir"
            editable={isEditing}
            displayValue={formatDate(profile.birthDate)}
            placeholder="Belum diisi"
            type="date"
            max={getLatestValidBirthDate()}
            value={draft.birthDate}
            onChange={(value) => setField("birthDate", value)}
            isSaving={isSaving}
          />
          <InfoField
            id="profile-gender"
            icon={UserRound}
            label="Jenis kelamin"
            editable={isEditing}
            displayValue={genderLabel(profile.gender)}
            placeholder="Belum ditentukan"
            options={genderOptions}
            value={draft.gender}
            onChange={(value) => setField("gender", value)}
            isSaving={isSaving}
          />
          <InfoField
            id="profile-height"
            icon={Ruler}
            label="Tinggi badan"
            editable={isEditing}
            displayValue={profile.heightCm ? `${profile.heightCm} cm` : ""}
            placeholder="cm"
            type="number"
            min="30"
            max="250"
            step="any"
            value={draft.heightCm}
            onChange={(value) => setField("heightCm", value)}
            isSaving={isSaving}
          />
          <InfoField
            id="profile-weight"
            icon={Scale}
            label="Berat badan"
            editable={isEditing}
            displayValue={profile.weightKg ? `${profile.weightKg} kg` : ""}
            placeholder="kg"
            type="number"
            min="2"
            max="300"
            step="any"
            value={draft.weightKg}
            onChange={(value) => setField("weightKg", value)}
            isSaving={isSaving}
          />
          <InfoField
            id="profile-activity-level"
            icon={Activity}
            label="Tingkat aktivitas"
            editable={isEditing}
            displayValue={activityLabel(profile.activityLevel)}
            placeholder="Belum ditentukan"
            options={activityOptions}
            value={draft.activityLevel}
            onChange={(value) => setField("activityLevel", value)}
            isSaving={isSaving}
          />
        </div>
      </CardContent>
    </Card>
  );
}
