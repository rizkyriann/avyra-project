// lib/schemas/food.ts
import { z } from "zod";

// ── Base field rules ──────────────────────────────────────────────
const nameField = z
  .string()
  .trim()
  .min(1, "Nama makanan wajib diisi")
  .max(150, "Nama makanan maksimal 150 karakter");

const categoryIdField = z.string().cuid("Kategori tidak valid");

const servingTypeField = z
  .string()
  .trim()
  .min(1, "Tipe serving wajib diisi (mis. gram, piece, cup, ml)")
  .max(30, "Tipe serving maksimal 30 karakter");

const servingWeightField = z.number().positive("Berat serving harus lebih dari 0");

// Semua field nutrisi wajib angka >= 0 (tidak boleh negatif)
const nutrientField = (label: string) => z.number().min(0, `${label} tidak boleh negatif`);

const descriptionField = z
  .string()
  .trim()
  .max(1000, "Deskripsi maksimal 1000 karakter")
  .optional()
  .nullable();

// ── Create Food (admin-only, lihat PRD Section 11 & 16) ──────────
export const createFoodSchema = z.object({
  name: nameField,
  categoryId: categoryIdField,
  servingType: servingTypeField,
  servingWeight: servingWeightField,
  calories: nutrientField("Kalori"),
  protein: nutrientField("Protein"),
  carbs: nutrientField("Karbohidrat"),
  fat: nutrientField("Lemak"),
  fiber: nutrientField("Serat").default(0),
  sugar: nutrientField("Gula").default(0),
  sodium: nutrientField("Sodium").default(0),
  description: descriptionField,
});

export type CreateFoodInput = z.infer<typeof createFoodSchema>;

// Custom food selalu dimiliki user yang sedang login. Schema dibuat strict
// agar ownership tidak dapat disisipkan melalui request body.
export const createUserFoodSchema = createFoodSchema.strict();

export type CreateUserFoodInput = z.infer<typeof createUserFoodSchema>;

// ── Update Food (semua field opsional, minimal 1 field dikirim) ───
// TIDAK pakai createFoodSchema.partial() — .partial() tidak membuang
// .default(0) di fiber/sugar/sodium, sehingga PATCH parsial akan
// diam-diam me-reset ketiganya ke 0 (bug yang sama dengan
// updateProfileSchema, lihat lib/schemas/profile.ts).
export const updateFoodSchema = z
  .object({
    name: nameField.optional(),
    categoryId: categoryIdField.optional(),
    servingType: servingTypeField.optional(),
    servingWeight: servingWeightField.optional(),
    calories: nutrientField("Kalori").optional(),
    protein: nutrientField("Protein").optional(),
    carbs: nutrientField("Karbohidrat").optional(),
    fat: nutrientField("Lemak").optional(),
    fiber: nutrientField("Serat").optional(),
    sugar: nutrientField("Gula").optional(),
    sodium: nutrientField("Sodium").optional(),
    description: descriptionField,
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Minimal satu field harus diisi untuk update",
  });

export type UpdateFoodInput = z.infer<typeof updateFoodSchema>;

// ── Params & Query schemas ────────────────────────────────────────
export const foodIdParamSchema = z.object({
  id: z.string().cuid("Food ID tidak valid"),
});

// Dipakai untuk GET /api/v1/admin/foods (list dengan cursor pagination)
// — lihat PRD Section 19. Endpoint search publik pakai subset-nya di
// bawah (publicFoodSearchQuerySchema).
export const foodSearchQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  categoryId: z.string().cuid().optional(),
  minProtein: z.coerce.number().min(0).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type FoodSearchQuery = z.infer<typeof foodSearchQuerySchema>;

// Dipakai untuk GET /api/v1/foods (typeahead search meal logging, task
// 2.3.1 / PRD Section 12) — hasil gabungan Food + Recipe user aktif.
// Param bernama `category` (bukan categoryId) mengikuti kontrak PRD
// Section 19: GET /api/v1/foods?search=&category=.
// TANPA cursor/minProtein: PRD Section 11 menyebut cursor pagination
// khusus "admin list views"; typeahead cukup limit hasil teratas, dan
// satu cursor tidak bisa merentang dua tabel (Food + Recipe).
export const publicFoodSearchQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  category: z.string().cuid("Kategori tidak valid").optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PublicFoodSearchQuery = z.infer<typeof publicFoodSearchQuerySchema>;

// ── CSV Import row schema (PRD Section 11 & 16) ───────────────────
// Dipakai untuk validasi per-baris saat admin import CSV.
// categoryId di sini diasumsikan sudah di-resolve dari nama kategori
// ke ID di service layer sebelum divalidasi (lihat catatan di bawah).
export const foodCsvRowSchema = z.object({
  name: nameField,
  categoryName: z.string().trim().min(1, "Kategori wajib diisi"),
  servingType: servingTypeField,
  servingWeight: z.coerce.number().positive("Berat serving harus lebih dari 0"),
  calories: z.coerce.number().min(0),
  protein: z.coerce.number().min(0),
  carbs: z.coerce.number().min(0),
  fat: z.coerce.number().min(0),
  fiber: z.coerce.number().min(0).default(0),
  sugar: z.coerce.number().min(0).default(0),
  sodium: z.coerce.number().min(0).default(0),
  description: z.string().trim().max(1000).optional(),
});

export type FoodCsvRow = z.infer<typeof foodCsvRowSchema>;
