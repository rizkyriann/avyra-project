// app/api/v1/goals/route.ts
import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { createNutritionGoalSchema, nutritionGoalQuerySchema } from "@/lib/schemas/nutritionGoal";
import { apiError, handleApiError, successResponse, createdResponse } from "@/lib/utils/api-response";

/**
 * GET /api/v1/goals?profileId=
 * Fetch active nutrition goal untuk profile tertentu.
 * PRD Section 14: "Goal versioning via effectiveFrom/effectiveTo".
 * Active goal = row dengan effectiveTo == null (latest).
 *
 * - Login wajib, ownership check via profile.userId
 * - Return active goal, atau null kalau belum ada goal
 * - Soft-deleted profile → 404
 */
async function getHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const query = nutritionGoalQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );

    // Verify ownership
    const profile = await prisma.profile.findUnique({
      where: { id: query.profileId },
      select: { userId: true, deletedAt: true },
    });
    if (!profile || profile.deletedAt) {
      return apiError.notFound("Profile tidak ditemukan.");
    }
    if (profile.userId !== authed.userId) {
      return apiError.forbidden("Profile ini bukan milik Anda.");
    }

    // Fetch active goal (effectiveTo == null)
    const goal = await prisma.nutritionGoal.findFirst({
      where: {
        profileId: query.profileId,
        effectiveTo: null,
      },
      orderBy: { effectiveFrom: "desc" },
    });

    return successResponse(goal || null);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/goals
 * Create new nutrition goal dengan versioning (PRD Section 14):
 * - Cari goal lama (effectiveTo == null)
 * - Set effectiveTo goal lama = sekarang (close old version)
 * - Create goal baru dengan effectiveFrom = sekarang, effectiveTo = null
 *
 * - Login wajib, ownership check via profile.userId
 * - Atomic transaction: close old + create new
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = createNutritionGoalSchema.parse(await request.json());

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

    // Versioning logic dalam transaction
    const now = new Date();
    const newGoal = await prisma.$transaction(async (tx) => {
      // Find & close old active goal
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

      // Create new active goal
      const created = await tx.nutritionGoal.create({
        data: {
          profileId: body.profileId,
          objective: body.objective,
          calories: body.calories,
          protein: body.protein,
          carbs: body.carbs,
          fat: body.fat,
          effectiveFrom: now,
          effectiveTo: null,
        },
      });

      return created;
    });

    return createdResponse(newGoal);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
