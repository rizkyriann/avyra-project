// lib/schemas/recipe.ts
import { z } from "zod";

// ── Base field rules ──────────────────────────────────────────────
const nameField = z
  .string()
  .trim()
  .min(1, "Nama resep wajib diisi")
  .max(150, "Nama resep maksimal 150 karakter");

const photoUrlField = z.string().optional().nullable();

const descriptionField = z
  .string()
  .trim()
  .max(1000, "Deskripsi maksimal 1000 karakter")
  .optional()
  .nullable();

const totalServingsField = z
  .number()
  .int("Jumlah porsi harus bilangan bulat")
  .positive("Jumlah porsi harus lebih dari 0")
  .max(100, "Jumlah porsi tidak realistis")
  .optional()
  .nullable();

const cookedWeightGramsField = z
  .number()
  .positive("Berat matang harus lebih dari 0")
  .max(50000, "Berat matang tidak realistis")
  .optional()
  .nullable();

// ── RecipeIngredient (nested, bukan endpoint terpisah) ────────────
// Ingredient selalu dikirim sebagai bagian dari payload create/update
// Recipe, bukan lewat endpoint sendiri — mengikuti flow PRD Section 13
// (tambah ingredient adalah bagian dari form recipe, bukan resource
// terpisah yang di-CRUD sendiri).
export const recipeIngredientInputSchema = z.object({
  foodId: z.string().cuid("Food ID tidak valid"),
  weightGrams: z
    .number()
    .positive("Berat ingredient harus lebih dari 0")
    .max(20000, "Berat ingredient tidak realistis"),
});

export type RecipeIngredientInput = z.infer<typeof recipeIngredientInputSchema>;

// ── Create Recipe (PRD Section 13) ────────────────────────────────
// userId TIDAK divalidasi di sini — diambil dari session di server.
// caloriesPerServe/proteinPerServe/dst TIDAK diterima dari client —
// dihitung oleh lib/services/nutrition.ts saat create/update (task 9.2).
export const createRecipeSchema = z
  .object({
    name: nameField,
    photoUrl: photoUrlField,
    description: descriptionField,
    totalServings: totalServingsField,
    cookedWeightGrams: cookedWeightGramsField,
    ingredients: z
      .array(recipeIngredientInputSchema)
      .min(1, "Resep harus punya minimal 1 ingredient"),
  })
  // Business rule (task 2.6.3 / PRD Section 13.4): totalServings ATAU
  // cookedWeightGrams, mutually exclusive — tidak boleh keduanya diisi,
  // tidak boleh keduanya kosong.
  .refine((data) => (data.totalServings != null) !== (data.cookedWeightGrams != null), {
    message:
      "Isi salah satu: Total Servings ATAU Final Cooked Weight, tidak boleh keduanya atau tidak sama sekali",
    path: ["totalServings"],
  });

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;

// Explicit boundary for private user recipe CRUD. Server-owned recipe fields
// are intentionally absent from this schema.
export const privateCreateRecipeSchema = createRecipeSchema;
export type PrivateCreateRecipeInput = z.infer<typeof privateCreateRecipeSchema>;

// ── Update Recipe ──────────────────────────────────────────────────
// Tidak pakai .partial() langsung seperti schema lain karena
// createRecipeSchema sudah dibungkus .refine() (ZodEffects), yang tidak
// punya method .partial(). Jadi didefinisikan ulang dari base object,
// lalu XOR rule di-refine lagi hanya kalau salah satu field dikirim.
const recipeBaseObject = z.object({
  name: nameField,
  photoUrl: photoUrlField,
  description: descriptionField,
  totalServings: totalServingsField,
  cookedWeightGrams: cookedWeightGramsField,
  ingredients: z
    .array(recipeIngredientInputSchema)
    .min(1, "Resep harus punya minimal 1 ingredient")
    .optional(),
});

export const updateRecipeSchema = recipeBaseObject
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk update",
  })
  .refine(
    (data) =>
      // Kalau salah satu field servings/cookedWeight dikirim di update,
      // tetap harus mutually exclusive terhadap dirinya sendiri.
      !(data.totalServings != null && data.cookedWeightGrams != null),
    {
      message: "Tidak boleh mengisi Total Servings dan Final Cooked Weight sekaligus",
      path: ["totalServings"],
    },
  );

export type UpdateRecipeInput = z.infer<typeof updateRecipeSchema>;

export const privateUpdateRecipeSchema = updateRecipeSchema;
export type PrivateUpdateRecipeInput = z.infer<typeof privateUpdateRecipeSchema>;

// Manual admin CRUD edits the same user-editable fields, but its route applies
// the stricter public-Food authorization boundary.
export const adminManualCreateRecipeSchema = createRecipeSchema;
export const adminManualUpdateRecipeSchema = updateRecipeSchema;

// ── Params & Query schemas ────────────────────────────────────────
export const recipeIdParamSchema = z.object({
  id: z.string().cuid("Recipe ID tidak valid"),
});

export const recipeListQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type RecipeListQuery = z.infer<typeof recipeListQuerySchema>;

// ── Public Recipe Collection Query ────────────────────────────────
export const publicRecipeListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
