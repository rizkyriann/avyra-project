// app/api/v1/admin/foods/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { z } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { createFoodSchema, foodSearchQuerySchema } from "@/lib/schemas/food";
import { recordAuditLog } from "@/lib/services/auditLog";
import {
  apiError,
  createdResponse,
  handleApiError,
  paginatedResponse,
} from "@/lib/utils/api-response";

// Query admin list = query search publik + opsi lihat data ter-soft-delete
// (PRD Section 16: soft delete recoverable — admin perlu bisa melihatnya).
const adminFoodListQuerySchema = foodSearchQuerySchema.extend({
  userId: z.literal("null").optional(),
  includeDeleted: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

/**
 * GET /api/v1/admin/foods?search=&categoryId=&minProtein=&cursor=&limit=&includeDeleted=
 * List Food dengan realtime search + filter + cursor pagination
 * (PRD Section 11 & 19).
 */
async function getHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const query = adminFoodListQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

    const foods = await prisma.food.findMany({
      where: {
        ...(query.userId === "null" ? { userId: null } : {}),
        ...(query.includeDeleted ? {} : { deletedAt: null }),
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: "insensitive" } },
                { category: { name: { contains: query.search, mode: "insensitive" } } },
              ],
            }
          : {}),
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.minProtein !== undefined ? { protein: { gte: query.minProtein } } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      // Ambil limit+1 untuk tahu ada halaman berikutnya tanpa query count.
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = foods.length > query.limit;
    const data = hasMore ? foods.slice(0, query.limit) : foods;

    return paginatedResponse(data, {
      nextCursor: hasMore ? data[data.length - 1].id : null,
      hasMore,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/admin/foods
 * Create Food. Duplicate name TIDAK di-block (PRD Section 11: brand
 * variants boleh share nama) — warning duplikat urusan UI admin (2.2.5).
 */
async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }
    const input = createFoodSchema.parse(body);

    // Pastikan kategori ada & belum di-soft-delete (FK constraint hanya
    // menjaga keberadaan row, tidak peduli deletedAt).
    const category = await prisma.foodCategory.findFirst({
      where: { id: input.categoryId, deletedAt: null },
    });
    if (!category) {
      return apiError.validation("Kategori tidak ditemukan.", [
        { field: "categoryId", issue: "Kategori tidak ditemukan atau sudah dihapus" },
      ]);
    }

    const food = await prisma.food.create({
      data: input,
      include: { category: { select: { id: true, name: true } } },
    });

    // Record audit log for CREATE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "CREATE",
      entityType: "Food",
      entityId: food.id,
    });

    return createdResponse(food);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
