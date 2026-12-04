import { withApiLogging } from "@/lib/utils/logger";

import { requireAuth } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { apiError, handleApiError, successResponse } from "@/lib/utils/api-response";

async function getHandler() {
  try {
    const authed = await requireAuth();
    if (!authed) return apiError.unauthorized();

    const categories = await prisma.foodCategory.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    return successResponse(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
