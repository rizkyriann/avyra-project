// lib/schemas/mealLog.ts
import { z } from "zod";

// ── Enum (harus sinkron dengan enum di schema.prisma) ─────────────
export const mealTypeSchema = z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]);

// ── Base field rules ───────────────────────────────────────────────
const profileIdField = z.string().cuid("Profile ID tidak valid");

const dateField = z.coerce.date({
  message: "Tanggal tidak valid",
});

const quantityGramsField = z
  .number()
  .positive("Kuantitas harus lebih dari 0")
  .max(20000, "Kuantitas tidak realistis");

// ── Create MealItem (POST /api/v1/meal-logs/items — PRD Section 12) ─
// Endpoint ini yang mengurus auto-create MealLog container kalau belum
// ada untuk kombinasi profileId+date+mealType (task 2.3.2).
// calories/protein/carbs/fat/fiber/sugar/sodium TIDAK ada di sini —
// itu snapshot yang dihitung & disimpan server, bukan input client.
export const createMealItemSchema = z
  .object({
    profileId: profileIdField,
    date: dateField,
    mealType: mealTypeSchema,
    foodId: z.string().cuid("Food ID tidak valid").optional(),
    recipeId: z.string().cuid("Recipe ID tidak valid").optional(),
    quantityGrams: quantityGramsField,
  })
  // Business rule (PRD Section 18): MealItem merujuk foodId ATAU
  // recipeId, tidak boleh keduanya atau tidak sama sekali.
  .refine((data) => (data.foodId != null) !== (data.recipeId != null), {
    message: "Isi salah satu: foodId ATAU recipeId, tidak boleh keduanya",
    path: ["foodId"],
  });

export type CreateMealItemInput = z.infer<typeof createMealItemSchema>;

// ── Update MealItem (PATCH — hanya kuantitas yang masuk akal diubah) ─
// Mengganti foodId/recipeId di item yang sudah ada tidak didukung —
// kalau user ingin ganti food, hapus item lalu buat baru (lebih aman
// untuk snapshot integrity, PRD Section 18).
export const updateMealItemSchema = z.object({
  quantityGrams: quantityGramsField,
});

export type UpdateMealItemInput = z.infer<typeof updateMealItemSchema>;

// ── Params schema ───────────────────────────────────────────────────
export const mealItemIdParamSchema = z.object({
  id: z.string().cuid("MealItem ID tidak valid"),
});

// ── Query schema — GET /api/v1/meal-logs?profileId=&date= ─────────
// Dipakai untuk single-day view (Calendar day detail, PRD Section 10).
export const mealLogDayQuerySchema = z.object({
  profileId: profileIdField,
  date: dateField,
});

export type MealLogDayQuery = z.infer<typeof mealLogDayQuerySchema>;

// ── Query schema — range bulanan (Calendar grid, task 2.4.1) ───────
export const mealLogRangeQuerySchema = z
  .object({
    profileId: profileIdField,
    from: dateField,
    to: dateField,
  })
  .refine((data) => data.from <= data.to, {
    message: "'from' tidak boleh setelah 'to'",
    path: ["from"],
  });

export type MealLogRangeQuery = z.infer<typeof mealLogRangeQuerySchema>;
