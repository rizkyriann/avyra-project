import type { NextRequest } from "next/server";
import { ZodError } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import {
  recipeImportPreviewRequestSchema,
  type RecipeImportPreviewRequest,
} from "@/lib/schemas/recipe-import";
import { saveRecipeImportArtifactV2 } from "@/lib/services/recipe-import-artifact";
import { buildRecipeImportPreviewV2 } from "@/lib/services/recipe-import-v2";
import { handleApiError, successResponse, zodErrorToDetails, apiError } from "@/lib/utils/api-response";
import { checkRecipePreviewRateLimit } from "@/lib/utils/rate-limit";
import { withApiLogging } from "@/lib/utils/logger";

export const runtime = "nodejs";

async function postHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const rateLimitResponse = await checkRecipePreviewRateLimit(guard.admin.userId);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json().catch(() => null);
    if (body === null) {
      return apiError.importer("INVALID_INPUT", "Body request harus berupa JSON yang valid.");
    }

    let input: RecipeImportPreviewRequest;
    try {
      input = recipeImportPreviewRequestSchema.parse(body);
    } catch (error) {
      if (error instanceof ZodError) {
        return apiError.importer(
          "INVALID_INPUT",
          "Satu atau lebih field sumber tidak valid.",
          zodErrorToDetails(error),
        );
      }
      throw error;
    }

    const assembly = await buildRecipeImportPreviewV2(input, {
      adminId: guard.admin.userId,
    });
    await saveRecipeImportArtifactV2(assembly.artifact);

    return successResponse(assembly.preview);
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
