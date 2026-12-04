// lib/schemas/nutritionGoal.ts
import { z } from "zod";
import { getAppDateOnly, getLatestValidBirthDate } from "@/lib/utils/date";

// ── Enum (harus sinkron dengan enum di schema.prisma) ─────────────
export const goalObjectiveSchema = z.enum(["LOSE", "MAINTAIN", "GAIN"]);

// ── Base field rules ───────────────────────────────────────────────
const profileIdField = z.string().cuid("Profile ID tidak valid");

const caloriesField = z
  .number()
  .positive("Target kalori harus lebih dari 0")
  .max(10000, "Target kalori tidak realistis");

const macroField = (label: string) =>
  z
    .number()
    .min(0, `Target ${label} tidak boleh negatif`)
    .max(1000, `Target ${label} tidak realistis`);

// ── Create NutritionGoal (POST /api/v1/goals — PRD Section 14) ────
// effectiveFrom/effectiveTo TIDAK diterima dari client — effectiveFrom
// di-set server ke waktu saat ini, dan effectiveTo goal LAMA di-set
// server saat goal baru dibuat (versioning, task 2.7.1).
export const createNutritionGoalSchema = z.object({
  profileId: profileIdField,
  objective: goalObjectiveSchema.default("MAINTAIN"),
  calories: caloriesField,
  protein: macroField("protein"),
  carbs: macroField("karbohidrat"),
  fat: macroField("lemak"),
});

export type CreateNutritionGoalInput = z.infer<typeof createNutritionGoalSchema>;

// ── Update NutritionGoal ────────────────────────────────────────────
// Catatan: sesuai desain versioning di PRD Section 14, "update" goal
// idealnya berarti membuat row NutritionGoal baru (bukan mutasi row
// lama), supaya histori goal per tanggal tetap akurat untuk evaluasi
// status warna Calendar/Dashboard. Schema ini disediakan untuk kasus
// koreksi data ringan (mis. salah ketik) yang TIDAK butuh versioning
// baru — service layer yang memutuskan mana yang dipakai.
export const updateNutritionGoalSchema = z
  .object({
    objective: goalObjectiveSchema,
    calories: caloriesField,
    protein: macroField("protein"),
    carbs: macroField("karbohidrat"),
    fat: macroField("lemak"),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk update",
  });

export type UpdateNutritionGoalInput = z.infer<typeof updateNutritionGoalSchema>;

// ── Params & Query schemas ────────────────────────────────────────
export const nutritionGoalIdParamSchema = z.object({
  id: z.string().cuid("Goal ID tidak valid"),
});

// GET /api/v1/goals?profileId= — ambil goal aktif (effectiveTo == null)
export const nutritionGoalQuerySchema = z.object({
  profileId: profileIdField,
});

export type NutritionGoalQuery = z.infer<typeof nutritionGoalQuerySchema>;

// ── Suggest Goal (BMR/TDEE, task 2.7.2 — PRD Section 14) ──────────
// Endpoint terpisah: POST /api/v1/goals/suggest
// Mengembalikan angka usulan yang MASIH BISA diedit user sebelum
// dikirim ulang lewat createNutritionGoalSchema — tidak langsung
// menyimpan ke DB.
export const suggestNutritionGoalSchema = z.object({
  profileId: profileIdField,
  objective: goalObjectiveSchema,
});

export type SuggestNutritionGoalInput = z.infer<typeof suggestNutritionGoalSchema>;

// ── Setup Goal (Onboarding — POST /api/v1/goals/setup) ────────────
// Endpoint atomik yang melakukan update profil + suggest + save goal
// dalam satu transaksi. Semua field wajib diisi karena dibutuhkan
// untuk kalkulasi BMR/TDEE.
export const setupGoalSchema = z.object({
  profileId: z.string().cuid("Profile ID tidak valid"),
  gender: z.enum(["MALE", "FEMALE"]), // UNSPECIFIED ditolak — butuh gender untuk BMR
  birthDate: z.coerce
    .date()
    .refine((date) => getAppDateOnly(date) <= getLatestValidBirthDate(), "Usia minimal 1 tahun"),
  heightCm: z
    .number()
    .positive("Tinggi badan harus lebih dari 0")
    .min(30, "Tinggi badan tidak realistis")
    .max(250, "Tinggi badan tidak realistis"),
  weightKg: z
    .number()
    .positive("Berat badan harus lebih dari 0")
    .min(2, "Berat badan tidak realistis")
    .max(300, "Berat badan tidak realistis"),
  activityLevel: z.enum(["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"]),
  objective: goalObjectiveSchema,
});

export type SetupGoalInput = z.infer<typeof setupGoalSchema>;
