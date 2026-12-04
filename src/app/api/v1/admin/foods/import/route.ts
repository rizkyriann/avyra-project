// app/api/v1/admin/foods/import/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import type { Prisma } from "@/generated/prisma/client";
import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { foodCsvRowSchema } from "@/lib/schemas/food";
import { recordAuditLog } from "@/lib/services/auditLog";
import {
  apiError,
  handleApiError,
  successResponse,
  zodErrorToDetails,
} from "@/lib/utils/api-response";
import { importRateLimit, checkRateLimit } from "@/lib/utils/rate-limit";
import { parseCsvWithHeader } from "@/lib/utils/csv";

// Kolom yang wajib ada di header CSV (lowercase — header di-normalize
// oleh parseCsvWithHeader). Sinkron dengan foodCsvRowSchema &
// urutan kolom export (lihat ../export/route.ts).
const REQUIRED_COLUMNS = [
  "name",
  "categoryname",
  "servingtype",
  "servingweight",
  "calories",
  "protein",
  "carbs",
  "fat",
] as const;

const OPTIONAL_COLUMNS = ["fiber", "sugar", "sodium", "description"] as const;

// Batas wajar untuk bulk upload — mencegah request raksasa.
const MAX_ROWS = 1000;

interface ImportRowError {
  row: number; // 1-based, mengikuti nomor baris data di file (tanpa header)
  field: string;
  issue: string;
}

/**
 * POST /api/v1/admin/foods/import
 * CSV import admin-only dengan validasi per-baris — PRD Section 11:
 * "bulk upload with row-level validation report (success/failure per
 * row)". Baris valid tetap diimport walau ada baris invalid (PRD
 * Section 23: "no all-or-nothing failure").
 *
 * Body: multipart/form-data dengan field `file`, ATAU raw text/csv.
 * Kolom: name,categoryName,servingType,servingWeight,calories,protein,
 *        carbs,fat[,fiber,sugar,sodium,description]
 * Kategori dirujuk via NAMA (case-insensitive) — harus sudah ada &
 * aktif; import TIDAK auto-create kategori (taxonomy dikelola lewat
 * Category CRUD, PRD Section 16).
 */
async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    // Anti abuse: batasi jumlah import per admin (bulk write ke DB).
    const limited = await checkRateLimit(importRateLimit, guard.admin.userId);
    if (limited) return limited;

    // ── Ambil isi CSV dari multipart atau raw body ────────────────
    let csvText: string;
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      const file = formData?.get("file");
      if (!(file instanceof File)) {
        return apiError.validation("File CSV wajib dikirim di field `file`.");
      }
      csvText = await file.text();
    } else {
      csvText = await request.text();
    }
    if (!csvText.trim()) {
      return apiError.validation("File CSV kosong.");
    }

    // ── Parse & cek header ────────────────────────────────────────
    const { header, records } = parseCsvWithHeader(csvText);
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !header.includes(col));
    if (missingColumns.length > 0) {
      return apiError.validation("Header CSV tidak lengkap.", [
        { field: "header", issue: `Kolom wajib hilang: ${missingColumns.join(", ")}` },
      ]);
    }
    if (records.length === 0) {
      return apiError.validation("CSV tidak punya baris data.");
    }
    if (records.length > MAX_ROWS) {
      return apiError.validation(
        `Maksimal ${MAX_ROWS} baris per import (file berisi ${records.length} baris).`,
      );
    }

    // ── Resolve nama kategori → ID (case-insensitive, hanya aktif) ─
    const categories = await prisma.foodCategory.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
    });
    const categoryIdByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

    // ── Validasi per-baris ────────────────────────────────────────
    const errors: ImportRowError[] = [];
    const validRows: Prisma.FoodCreateManyInput[] = [];

    records.forEach((record, index) => {
      const rowNumber = index + 1;

      // String kosong dari CSV = field tidak diisi → biarkan
      // .default() / .optional() di schema yang menangani.
      const raw: Record<string, string> = {};
      for (const key of [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS]) {
        if (record[key] !== undefined && record[key] !== "") raw[key] = record[key];
      }

      const parsed = foodCsvRowSchema.safeParse({
        name: raw.name,
        categoryName: raw.categoryname,
        servingType: raw.servingtype,
        servingWeight: raw.servingweight,
        calories: raw.calories,
        protein: raw.protein,
        carbs: raw.carbs,
        fat: raw.fat,
        fiber: raw.fiber,
        sugar: raw.sugar,
        sodium: raw.sodium,
        description: raw.description,
      });

      if (!parsed.success) {
        errors.push(
          ...zodErrorToDetails(parsed.error).map((detail) => ({
            row: rowNumber,
            ...detail,
          })),
        );
        return;
      }

      const categoryId = categoryIdByName.get(parsed.data.categoryName.toLowerCase());
      if (!categoryId) {
        errors.push({
          row: rowNumber,
          field: "categoryName",
          issue: `Kategori "${parsed.data.categoryName}" tidak ditemukan atau sudah dihapus`,
        });
        return;
      }

      const { categoryName, ...foodData } = parsed.data;
      void categoryName; // hanya dipakai untuk resolve categoryId di atas
      validRows.push({ ...foodData, categoryId });
    });

    // ── Insert baris valid (baris invalid dilaporkan, bukan gagal total) ─
    if (validRows.length > 0) {
      await prisma.food.createMany({
        data: validRows,
      });
    }

    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "IMPORT",
      entityType: "Food",
      entityId: "bulk",
      diff: {
        totalRows: records.length,
        imported: validRows.length,
        failed: new Set(errors.map((error) => error.row)).size,
      },
    });

    return successResponse({
      summary: {
        totalRows: records.length,
        imported: validRows.length,
        failed: new Set(errors.map((error) => error.row)).size,
      },
      errors,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
