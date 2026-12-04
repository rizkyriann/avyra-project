// app/api/v1/admin/categories/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { z } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { createFoodCategorySchema, foodCategoryListQuerySchema } from "@/lib/schemas/foodCategory";
import { recordAuditLog } from "@/lib/services/auditLog";
import {
  apiError,
  createdResponse,
  handleApiError,
  paginatedResponse,
} from "@/lib/utils/api-response";

// Admin boleh melihat kategori ter-soft-delete untuk audit dan arsip.
const adminCategoryListQuerySchema = foodCategoryListQuerySchema.extend({
  includeDeleted: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

/**
 * GET /api/v1/admin/categories?search=&cursor=&limit=&includeDeleted=
 * List FoodCategory dengan search + cursor pagination (PRD Section 16 & 19).
 * Sertakan jumlah food per kategori — dipakai UI admin untuk menampilkan
 * kategori mana yang masih direferensikan (tidak bisa dihapus).
 */
async function getHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const query = adminCategoryListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    const categories = await prisma.foodCategory.findMany({
      where: {
        ...(query.includeDeleted ? {} : { deletedAt: null }),
        ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {}),
      },
      include: {
        _count: {
          select: {
            foods: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      // Ambil limit+1 untuk tahu ada halaman berikutnya tanpa query count.
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = categories.length > query.limit;
    const data = hasMore ? categories.slice(0, query.limit) : categories;

    return paginatedResponse(data, {
      nextCursor: hasMore ? data[data.length - 1].id : null,
      hasMore,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/admin/categories
 * Create FoodCategory. Nama unique di level DB — duplikat dibalas 409
 * otomatis via handleApiError (P2002).
 */
async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }
    const input = createFoodCategorySchema.parse(body);

    const category = await prisma.foodCategory.create({ data: input });

    // Record audit log for CREATE action
    await recordAuditLog({
      adminId: guard.admin.userId,
      action: "CREATE",
      entityType: "FoodCategory",
      entityId: category.id,
    });

    return createdResponse(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
