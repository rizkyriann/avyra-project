// app/api/v1/goals/suggest/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { suggestNutritionGoalSchema } from "@/lib/schemas/nutritionGoal";
import { suggestGoal } from "@/lib/services/goals";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * POST /api/v1/goals/suggest
 * Auto-suggest nutrition goal berdasarkan profile data (BMR/TDEE).
 * User dapat edit angka sebelum save lewat POST /api/v1/goals.
 * PRD Section 14: "auto-suggest goal (BMR/TDEE) dari profile data, tetap editable".
 *
 * - Login wajib, ownership check via profile.userId
 * - Validasi profile complete (gender, birthDate, height, weight, activityLevel)
 * - Return suggested { calories, protein, carbs, fat, objective } untuk objective tertentu
 * - TIDAK menyimpan ke DB (cuma suggest dulu)
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = suggestNutritionGoalSchema.parse(await request.json());

    // Fetch profile
    const profile = await prisma.profile.findUnique({
      where: { id: body.profileId },
      select: {
        userId: true,
        deletedAt: true,
        gender: true,
        birthDate: true,
        heightCm: true,
        weightKg: true,
        activityLevel: true,
      },
    });

    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== authed.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    // Suggest goal (throw error kalau data incomplete)
    try {
      const suggested = suggestGoal(
        {
          gender: profile.gender,
          birthDate: profile.birthDate,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          activityLevel: profile.activityLevel,
        },
        body.objective,
      );

      return successResponse(suggested);
    } catch (error) {
      // suggestGoal throw Error kalau data incomplete
      if (error instanceof Error) {
        return apiError.validation("Data profile tidak lengkap untuk suggest goal", [
          { field: "profile", issue: error.message },
        ]);
      }
      throw error;
    }
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
