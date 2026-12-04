// app/api/v1/meal-logs/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { mealLogDayQuerySchema, mealLogRangeQuerySchema } from "@/lib/schemas/mealLog";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";
import { toUTCDateOnly } from "@/lib/utils/date";

/**
 * GET /api/v1/meal-logs
 * Fetch MealLogs untuk profile tertentu. Support 2 mode:
 *
 * 1. Single day (PRD Section 10 — day detail view):
 *    ?profileId=<id>&date=<ISO date>
 *    Return: MealLogs untuk hari itu (4 meal types: BREAKFAST, LUNCH, DINNER, SNACK)
 *            + items per meal dengan nutrition snapshot
 *
 * 2. Range (PRD Section 10 — calendar grid view):
 *    ?profileId=<id>&from=<ISO date>&to=<ISO date>
 *    Return: MealLogs dalam range [from, to] inclusive
 *            Aggregate nutrition per day (untuk warna status di calendar)
 *
 * - Login wajib, ownership check via profile.userId
 * - Soft-deleted profile → 404
 */
async function getHandler(request: NextRequest) {
  try {
    const session = await requireAuth();
    if (!session) return apiError.unauthorized();

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);

    // Deteksi mode: single day atau range
    const isSingleDay = "date" in searchParams && !("from" in searchParams);
    const isRange = "from" in searchParams && "to" in searchParams;

    if (!isSingleDay && !isRange) {
      return apiError.validation(
        "Harus isi (profileId + date) untuk single day ATAU (profileId + from + to) untuk range",
        [{ field: "query", issue: "Parameter tidak valid" }],
      );
    }

    // Validasi ownership
    const profileId = searchParams.profileId as string;
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { userId: true, deletedAt: true },
    });
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== session.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    if (isSingleDay) {
      // Mode 1: Single day
      const query = mealLogDayQuerySchema.parse(searchParams);
      const date = toUTCDateOnly(query.date);

      const mealLogs = await prisma.mealLog.findMany({
        where: {
          profileId: query.profileId,
          date,
        },
        include: {
          items: {
            include: {
              food: { select: { name: true } },
              recipe: { select: { name: true } },
            },
            orderBy: { id: "asc" },
          },
        },
        orderBy: { mealType: "asc" },
      });

      return successResponse({
        date: date.toISOString().split("T")[0],
        meals: mealLogs.map((ml) => ({
          id: ml.id,
          mealType: ml.mealType,
          items: ml.items,
          totals: ml.items.length > 0 ? aggregateNutrition(ml.items) : null,
        })),
      });
    } else {
      // Mode 2: Range (bulanan)
      const query = mealLogRangeQuerySchema.parse(searchParams);
      const from = toUTCDateOnly(query.from);
      const to = toUTCDateOnly(query.to);

      const mealLogs = await prisma.mealLog.findMany({
        where: {
          profileId: query.profileId,
          date: {
            gte: from,
            lte: to,
          },
        },
        include: {
          items: {
            select: {
              calories: true,
              protein: true,
              carbs: true,
              fat: true,
              fiber: true,
              sugar: true,
              sodium: true,
            },
          },
        },
        orderBy: { date: "asc" },
      });

      // Group by date & aggregate per day
      const byDate = new Map<string, typeof mealLogs>();
      mealLogs.forEach((ml) => {
        const dateKey = ml.date.toISOString().split("T")[0];
        if (!byDate.has(dateKey)) byDate.set(dateKey, []);
        byDate.get(dateKey)!.push(ml);
      });

      const dayStats = Array.from(byDate.entries()).map(([date, logs]) => {
        const allItems = logs.flatMap((log) => log.items);
        return {
          date,
          mealCount: logs.length,
          totals: allItems.length > 0 ? aggregateNutrition(allItems) : null,
        };
      });

      return successResponse({
        from: from.toISOString().split("T")[0],
        to: to.toISOString().split("T")[0],
        days: dayStats,
      });
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Helper: aggregate nutrition dari array items
 */
function aggregateNutrition(
  items: Array<{
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  }>,
) {
  return items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
      fiber: acc.fiber + item.fiber,
      sugar: acc.sugar + item.sugar,
      sodium: acc.sodium + item.sodium,
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    },
  );
}

export const GET = withApiLogging(getHandler);
