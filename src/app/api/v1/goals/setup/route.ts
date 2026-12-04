// app/api/v1/goals/setup/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { setupGoalSchema } from "@/lib/schemas/nutritionGoal";
import { suggestGoal } from "@/lib/services/goals";
import { apiError, handleApiError, createdResponse } from "@/lib/utils/api-response";

/**
 * POST /api/v1/goals/setup
 * Endpoint atomik untuk onboarding: update profil + suggest goal + save goal
 * dalam satu transaksi database.
 * 
 * Flow:
 * 1. Update profile (gender, birthDate, heightCm, weightKg, activityLevel)
 * 2. Calculate BMR → TDEE → macros (in-memory, menggunakan suggestGoal())
 * 3. Save goal baru (dengan versioning: close old active goal + create new)
 * 
 * Semua berhasil ATAU semua gagal (atomic transaction).
 * 
 * - Login wajib, ownership check via profile.userId
 * - Validasi semua field required (profile data + objective)
 * - suggestGoal() di dalam transaksi untuk konsistensi data
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = setupGoalSchema.parse(await request.json());

    // Verify ownership
    const profile = await prisma.profile.findUnique({
      where: { id: body.profileId },
      select: { userId: true, deletedAt: true },
    });

    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== authed.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    // Atomic transaction: update profile + suggest + save goal
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update profile
      const updatedProfile = await tx.profile.update({
        where: { id: body.profileId },
        data: {
          gender: body.gender,
          birthDate: body.birthDate,
          heightCm: body.heightCm,
          weightKg: body.weightKg,
          activityLevel: body.activityLevel,
        },
      });

      // 2. Calculate goal IN-MEMORY dari data yang baru di-update
      //    suggestGoal() adalah pure function, tidak akses DB
      const suggested = suggestGoal(
        {
          gender: updatedProfile.gender,
          birthDate: updatedProfile.birthDate,
          heightCm: updatedProfile.heightCm,
          weightKg: updatedProfile.weightKg,
          activityLevel: updatedProfile.activityLevel,
        },
        body.objective,
      );

      // 3. Close old active goal (jika ada)
      const oldGoal = await tx.nutritionGoal.findFirst({
        where: {
          profileId: body.profileId,
          effectiveTo: null,
        },
      });

      if (oldGoal) {
        await tx.nutritionGoal.update({
          where: { id: oldGoal.id },
          data: { effectiveTo: now },
        });
      }

      // 4. Create new goal
      const newGoal = await tx.nutritionGoal.create({
        data: {
          profileId: body.profileId,
          objective: suggested.objective,
          calories: suggested.calories,
          protein: suggested.protein,
          carbs: suggested.carbs,
          fat: suggested.fat,
          effectiveFrom: now,
          effectiveTo: null,
        },
      });

      return {
        profile: {
          id: updatedProfile.id,
          gender: updatedProfile.gender,
          birthDate: updatedProfile.birthDate,
          heightCm: updatedProfile.heightCm,
          weightKg: updatedProfile.weightKg,
          activityLevel: updatedProfile.activityLevel,
        },
        goal: {
          id: newGoal.id,
          objective: newGoal.objective,
          calories: newGoal.calories,
          protein: newGoal.protein,
          carbs: newGoal.carbs,
          fat: newGoal.fat,
          effectiveFrom: newGoal.effectiveFrom,
          effectiveTo: newGoal.effectiveTo,
        },
      };
    });

    return createdResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
