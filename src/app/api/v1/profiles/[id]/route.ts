// app/api/v1/profiles/[id]/route.ts
import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { profileIdParamSchema, updateProfileSchema } from "@/lib/schemas/profile";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

type RouteParams = { params: Promise<{ id: string }> };

/**
 * Ambil profile by id + enforce ownership (PRD Section 19: route handler
 * verifikasi profile.userId === session.userId sebelum mutasi).
 *
 * Profile milik user lain dibalas NOT_FOUND (bukan FORBIDDEN) supaya
 * tidak membocorkan keberadaan profile orang lain (id enumeration).
 */
async function findOwnedProfile(id: string, userId: string) {
  return prisma.profile.findFirst({
    where: { id, userId, deletedAt: null },
  });
}

/** GET /api/v1/profiles/:id */
async function getHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = profileIdParamSchema.parse(await params);

    const profile = await findOwnedProfile(id, authed.userId);
    if (!profile) return apiError.notFound("Profile tidak ditemukan");

    return successResponse(profile);
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/v1/profiles/:id */
async function patchHandler(request: NextRequest, { params }: RouteParams) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = profileIdParamSchema.parse(await params);

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.validation("Body request harus berupa JSON yang valid.");
    }
    const input = updateProfileSchema.parse(body);

    const profile = await findOwnedProfile(id, authed.userId);
    if (!profile) return apiError.notFound("Profile tidak ditemukan");

    const updated = await prisma.profile.update({
      where: { id: profile.id },
      data: input,
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/v1/profiles/:id
 * Soft delete (set deletedAt) + business rule PRD Section 7:
 * "Deleting the last remaining profile is disallowed — a User must
 * always have ≥1 profile."
 */
async function deleteHandler(_request: NextRequest, { params }: RouteParams) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const { id } = profileIdParamSchema.parse(await params);

    const profile = await findOwnedProfile(id, authed.userId);
    if (!profile) return apiError.notFound("Profile tidak ditemukan");

    const activeCount = await prisma.profile.count({
      where: { userId: authed.userId, deletedAt: null },
    });
    if (activeCount <= 1) {
      return apiError.conflict("Profile terakhir tidak boleh dihapus — akun harus punya minimal 1 profile.");
    }

    const deleted = await prisma.profile.update({
      where: { id: profile.id },
      data: { deletedAt: new Date() },
    });

    return successResponse(deleted);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const PATCH = withApiLogging(patchHandler);
export const DELETE = withApiLogging(deleteHandler);
