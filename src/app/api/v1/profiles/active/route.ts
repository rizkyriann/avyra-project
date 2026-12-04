import { NextRequest, NextResponse } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

/**
 * POST /api/v1/profiles/active
 * Set active profile ID in cookie
 */
async function postHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const body = await request.json().catch(() => null);
    if (!body?.profileId) {
      return apiError.validation("profileId is required");
    }

    // Verify profile exists and belongs to user
    const profile = await prisma.profile.findFirst({
      where: {
        id: body.profileId,
        userId: authed.userId,
        deletedAt: null,
      },
    });

    if (!profile) {
      return apiError.notFound("Profile not found or does not belong to you");
    }

    // Set cookie
    const response = successResponse({ profileId: profile.id });
    response.cookies.set("active-profile-id", profile.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365, // 1 year
      path: "/",
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/v1/profiles/active
 * Get active profile ID from cookie
 */
async function getHandler(request: NextRequest) {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const profileId = request.cookies.get("active-profile-id")?.value;

    if (!profileId) {
      return successResponse({ profileId: null });
    }

    // Verify profile still exists and belongs to user
    const profile = await prisma.profile.findFirst({
      where: {
        id: profileId,
        userId: authed.userId,
        deletedAt: null,
      },
    });

    return successResponse({ profileId: profile?.id || null });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
export const POST = withApiLogging(postHandler);
