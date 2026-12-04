// app/api/v1/admin/foods/export/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { z } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { handleApiError } from "@/lib/utils/api-response";
import { toCsv } from "@/lib/utils/csv";

// Filter export = subset filter list admin (tanpa pagination — export
// selalu full/filtered dump, PRD Section 11: "full or filtered export
// for backup/audit").
const exportQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  categoryId: z.string().cuid().optional(),
  includeDeleted: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

// Urutan kolom sinkron dengan format import (../import/route.ts) —
// hasil export bisa langsung di-import balik.
const CSV_HEADER = [
  "name",
  "categoryName",
  "servingType",
  "servingWeight",
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "sugar",
  "sodium",
  "description",
];

/**
 * GET /api/v1/admin/foods/export?search=&categoryId=&includeDeleted=
 * CSV export admin-only untuk backup/audit — PRD Section 11 & 16.
 * Response text/csv sebagai attachment, BUKAN JSON envelope.
 */
async function getHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const query = exportQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

    const foods = await prisma.food.findMany({
      where: {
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
      },
      include: { category: { select: { name: true } } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    const csv = toCsv(
      CSV_HEADER,
      foods.map((food) => [
        food.name,
        food.category.name,
        food.servingType,
        food.servingWeight,
        food.calories,
        food.protein,
        food.carbs,
        food.fat,
        food.fiber,
        food.sugar,
        food.sodium,
        food.description ?? "",
      ]),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="foods-export.csv"',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
