// lib/schemas/profile.ts
import { z } from "zod";
import { getAppDateOnly, getLatestValidBirthDate } from "@/lib/utils/date";

// ── Enums (harus sinkron dengan enum di schema.prisma) ──────────────
export const genderSchema = z.enum(["MALE", "FEMALE", "UNSPECIFIED"]);
export const activityLevelSchema = z.enum([
  "SEDENTARY",
  "LIGHT",
  "MODERATE",
  "ACTIVE",
  "VERY_ACTIVE",
]);

// ── Base field rules ──────────────────────────────────────────────
const nameField = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(100, "Nama maksimal 100 karakter");

const photoUrlField = z.string().url("URL foto tidak valid").optional().nullable();

const birthDateField = z.coerce
  .date()
  .refine((date) => getAppDateOnly(date) <= getLatestValidBirthDate(), "Usia minimal 1 tahun")
  .optional()
  .nullable();

const heightCmField = z
  .number()
  .positive("Tinggi badan harus lebih dari 0")
  .min(30, "Tinggi badan tidak realistis")
  .max(250, "Tinggi badan tidak realistis")
  .optional()
  .nullable();

const weightKgField = z
  .number()
  .positive("Berat badan harus lebih dari 0")
  .min(2, "Berat badan tidak realistis")
  .max(300, "Berat badan tidak realistis")
  .optional()
  .nullable();

// ── Create Profile (input dari client) ───────────────────────────
// userId TIDAK divalidasi di sini — diambil dari session di server,
// bukan dari body request (mencegah user membuat profile atas nama user lain).
// isSelf juga tidak diterima dari client — di-set otomatis oleh sistem
// saat auto-create profile pertama (lihat PRD Section 8 & 7).
export const createProfileSchema = z.object({
  name: nameField,
  photoUrl: photoUrlField,
  gender: genderSchema.default("UNSPECIFIED"),
  birthDate: birthDateField,
  heightCm: heightCmField,
  weightKg: weightKgField,
  activityLevel: activityLevelSchema.default("MODERATE"),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;

// ── Update Profile (semua field opsional, minimal 1 field dikirim) ──
// TIDAK pakai createProfileSchema.partial() — .partial() tidak membuang
// .default() di gender/activityLevel, sehingga PATCH parsial akan diam-diam
// me-reset field tersebut ke default. Field di-declare ulang tanpa default.
export const updateProfileSchema = z
  .object({
    name: nameField.optional(),
    photoUrl: photoUrlField,
    gender: genderSchema.optional(),
    birthDate: birthDateField,
    heightCm: heightCmField,
    weightKg: weightKgField,
    activityLevel: activityLevelSchema.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Minimal satu field harus diisi untuk update",
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// ── Params schema (untuk validasi :id di route) ──────────────────
export const profileIdParamSchema = z.object({
  id: z.string().cuid("Profile ID tidak valid"),
});
