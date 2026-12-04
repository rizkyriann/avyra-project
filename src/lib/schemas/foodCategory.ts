// lib/schemas/foodCategory.ts
import { z } from "zod";

// ── Base field rules ──────────────────────────────────────────────
const nameField = z
  .string()
  .trim()
  .min(1, "Nama kategori wajib diisi")
  .max(50, "Nama kategori maksimal 50 karakter");

// ── Create FoodCategory (admin-only, PRD Section 16) ──────────────
export const createFoodCategorySchema = z.object({
  name: nameField,
});

export type CreateFoodCategoryInput = z.infer<typeof createFoodCategorySchema>;

// ── Update FoodCategory ────────────────────────────────────────────
export const updateFoodCategorySchema = createFoodCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk update",
  });

export type UpdateFoodCategoryInput = z.infer<typeof updateFoodCategorySchema>;

// ── Params & Query schemas ────────────────────────────────────────
export const foodCategoryIdParamSchema = z.object({
  id: z.string().cuid("Category ID tidak valid"),
});

export const foodCategoryListQuerySchema = z.object({
  search: z.string().trim().max(50).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type FoodCategoryListQuery = z.infer<typeof foodCategoryListQuerySchema>;
