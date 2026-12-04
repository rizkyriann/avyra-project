// app/api/v1/admin/categories/[id]/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { foodCategoryIdParamSchema, updateFoodCategorySchema } from "@/lib/schemas/foodCategory";
import { recordAuditLog, generateDiff, sanitizeForAudit } from "@/lib/services/auditLog";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

type RouteParams = { params: Promise<{ id: string }> };

const foodCountInclude = { _count: { select: { foods: true } } } as const;

/**
 * GET /api/v1/admin/categories/:id
 * Admin boleh melihat kategori ter-soft-delete untuk audit dan arsip —
 * jadi TIDAK difilter deletedAt di sini.
 */
async function getHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodCategoryIdParamSchema.parse(await params);

    const category = await prisma.foodCategory.findUnique({
      where: { id },
      include: foodCountInclude,
    });
    if (!category) return apiError.notFound("Kategori tidak ditemukan");

    return successResponse(category);
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/v1/admin/categories/:id */
async function patchHandler(request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodCategoryIdParamSchema.parse(await params);

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }
    const input = updateFoodCategorySchema.parse(body);

    const category = await prisma.foodCategory.findUnique({ where: { id } });
    if (!category) return apiError.notFound("Kategori tidak ditemukan");

    // Rename ke nama yang sudah dipakai dibalas 409 otomatis via
    // handleApiError (P2002 — name unique di level DB).
    const updated = await prisma.foodCategory.update({
      where: { id },
      data: input,
      include: foodCountInclude,
    });

    // Record audit log for UPDATE action
    const diff = generateDiff(sanitizeForAudit(category), sanitizeForAudit(input));
    if (Object.keys(diff).length > 0) {
      await recordAuditLog({
        adminId: guard.admin.userId,
        action: "UPDATE",
        entityType: "FoodCategory",
        entityId: id,
        diff,
      });
    }

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/v1/admin/categories/:id
 * Soft delete (set deletedAt), BLOCK kalau masih ada Food aktif yang
 * mereferensikan kategori ini — PRD Section 16: "category deletion
 * blocked if foods reference it (must reassign first)".
 * Food yang sudah di-soft-delete tidak menghalangi (sudah keluar dari
 * search dan tidak butuh kategori aktif lagi).
 */
async function deleteHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodCategoryIdParamSchema.parse(await params);

    const category = await prisma.foodCategory.findUnique({ where: { id } });
    if (!category) return apiError.notFound("Kategori tidak ditemukan");
    if (category.deletedAt) {
      return apiError.conflict("Kategori sudah dihapus sebelumnya.");
    }

    const referencingFoods = await prisma.food.count({
      where: { categoryId: id, deletedAt: null },
    });
    if (referencingFoods > 0) {
      return apiError.conflict(
        `Kategori masih direferensikan oleh ${referencingFoods} food aktif. Pindahkan food ke kategori lain dulu.`,
      );
    }

    const deleted = await prisma.foodCategory.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Record audit log for DELETE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "DELETE",
      entityType: "FoodCategory",
      entityId: id,
    });

    return successResponse(deleted);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
