// app/api/v1/profiles/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { createProfileSchema } from "@/lib/schemas/profile";
import { apiError, createdResponse, handleApiError, successResponse } from "@/lib/utils/api-response";

// PRD Section 8: soft cap jumlah profile per user untuk mencegah abuse.
const MAX_PROFILES_PER_USER = 10;

/**
 * GET /api/v1/profiles
 * List semua profile milik user yang sedang login (ownership implisit:
 * filter by session.userId, bukan dari query param).
 */
async function getHandler() {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const profiles = await prisma.profile.findMany({
      where: { userId: authed.userId, deletedAt: null },
      orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    });

    return successResponse(profiles);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/v1/profiles
 * Buat profile keluarga baru. userId SELALU dari session — client tidak
 * bisa membuat profile atas nama user lain. isSelf tidak diterima dari
 * client (hanya di-set sistem saat auto-create profile pertama).
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }

    const input = createProfileSchema.parse(body);

    const activeCount = await prisma.profile.count({
      where: { userId: authed.userId, deletedAt: null },
    });
    if (activeCount >= MAX_PROFILES_PER_USER) {
      return apiError.conflict(`Maksimal ${MAX_PROFILES_PER_USER} profile per akun.`);
    }

    const profile = await prisma.profile.create({
      data: {
        ...input,
        userId: authed.userId,
      },
    });

    return createdResponse(profile);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
