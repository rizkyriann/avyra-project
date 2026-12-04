// app/api/v1/statistics/dashboard/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { getDashboardStatistics } from "@/lib/services/statistics";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";
import { z } from "zod";

/**
 * GET /api/v1/statistics/dashboard?profileId=
 * Fetch dashboard statistics untuk profile tertentu (PRD Section 10 & 14):
 * - Today's totals (calories, macros)
 * - Last 7 days aggregate + average
 * - Top 10 recent foods (last 14 days, unique, sorted by date)
 *
 * - Login wajib, ownership check via profile.userId
 * - Soft-deleted profile → 404
 */
async function getHandler(request: NextRequest) {
  try {
    const session = await requireAuth();
    if (!session) return apiError.unauthorized();

    // Parse & validate profileId
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const querySchema = z.object({
      profileId: z.string().cuid("Profile ID tidak valid"),
    });
    const query = querySchema.parse(searchParams);

    // Verify ownership
    const profile = await prisma.profile.findUnique({
      where: { id: query.profileId },
      select: { userId: true, deletedAt: true },
    });
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== session.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    // Fetch statistics
    const stats = await getDashboardStatistics(query.profileId, profile.userId);

    return successResponse(stats);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
