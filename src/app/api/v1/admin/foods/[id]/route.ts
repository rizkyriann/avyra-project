// app/api/v1/admin/foods/[id]/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { Prisma } from "@/generated/prisma/client";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { foodIdParamSchema, updateFoodSchema } from "@/lib/schemas/food";
import { recordAuditLog, generateDiff, sanitizeForAudit } from "@/lib/services/auditLog";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

type RouteParams = { params: Promise<{ id: string }> };

const categoryInclude = { category: { select: { id: true, name: true } } } as const;

/**
 * GET /api/v1/admin/foods/:id
 * Admin boleh melihat food yang sudah di-soft-delete (untuk recovery,
 * PRD Section 16) — jadi TIDAK difilter deletedAt di sini.
 */
async function getHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodIdParamSchema.parse(await params);

    const food = await prisma.food.findUnique({
      where: { id },
      include: categoryInclude,
    });
    if (!food) return apiError.notFound("Food tidak ditemukan");

    return successResponse(food);
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/v1/admin/foods/:id */
async function patchHandler(request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodIdParamSchema.parse(await params);

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }
    const input = updateFoodSchema.parse(body);

    const food = await prisma.food.findUnique({ where: { id } });
    if (!food) return apiError.notFound("Food tidak ditemukan");

    // Kalau pindah kategori, pastikan kategori tujuan ada & aktif.
    if (input.categoryId) {
      const category = await prisma.foodCategory.findFirst({
        where: { id: input.categoryId, deletedAt: null },
      });
      if (!category) {
        return apiError.validation("Kategori tidak ditemukan.", [
          { field: "categoryId", issue: "Kategori tidak ditemukan atau sudah dihapus" },
        ]);
      }
    }

    const updated = await prisma.food.update({
      where: { id },
      data: input,
      include: categoryInclude,
    });

    // Record audit log for UPDATE action - capture what changed
    const diff = generateDiff(sanitizeForAudit(food), sanitizeForAudit(input));
    if (Object.keys(diff).length > 0) {
      await recordAuditLog({
        adminId: guard.admin.userId,
        action: "UPDATE",
        entityType: "Food",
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
 * DELETE /api/v1/admin/foods/:id
 * Soft delete (set deletedAt) — PRD Section 11: food ter-soft-delete
 * tetap direferensikan snapshot MealItem historis, tapi hilang dari
 * search. Idempotent-safe: delete kedua kali dibalas 409.
 */
async function deleteHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const { id } = foodIdParamSchema.parse(await params);

    const result = await prisma.$transaction(
      async (tx) => {
        // Serialize archive checks with recipe publication/reference writes.
        await tx.$queryRaw`SELECT "id" FROM "Food" WHERE "id" = ${id} FOR UPDATE`;

        const food = await tx.food.findUnique({ where: { id } });
        if (!food) return { status: "NOT_FOUND" as const };
        if (food.deletedAt) return { status: "ALREADY_DELETED" as const };

        const activePublicRecipeIngredient = await tx.recipeIngredient.findFirst({
          where: {
            foodId: id,
            recipe: { userId: null, deletedAt: null },
          },
          select: { recipeId: true },
        });
        if (activePublicRecipeIngredient) return { status: "IN_USE" as const };

        const deleted = await tx.food.update({
          where: { id },
          data: { deletedAt: new Date() },
          include: categoryInclude,
        });
        return { status: "DELETED" as const, food: deleted };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.status === "NOT_FOUND") return apiError.notFound("Food tidak ditemukan");
    if (result.status === "ALREADY_DELETED") {
      return apiError.conflict("Food sudah dihapus sebelumnya.");
    }
    if (result.status === "IN_USE") {
      return apiError.conflict("Food masih digunakan oleh recipe publik yang aktif.");
    }

    // Record audit log for DELETE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "DELETE",
      entityType: "Food",
      entityId: id,
    });

    return successResponse(result.food);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
