import type { NextRequest } from "next/server";
import { z, ZodError } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { loadRecipeImportArtifact, replaceRecipeImportArtifact } from "@/lib/services/recipe-import-artifact";
import { refreshRecipeImportArtifact } from "@/lib/services/recipe-import";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";
import { recipeImportPreviewSchema } from "@/lib/schemas/recipe-import";
import { handleApiError, successResponse, zodErrorToDetails, apiError } from "@/lib/utils/api-response";
import { checkRecipePreviewRateLimit } from "@/lib/utils/rate-limit";
import { withApiLogging } from "@/lib/utils/logger";

export const runtime = "nodejs";

const refreshRequestSchema = z.object({
  previewId: z.string().min(1).max(200),
});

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

    let input: z.infer<typeof refreshRequestSchema>;
    try {
      input = refreshRequestSchema.parse(body);
    } catch (error) {
      if (error instanceof ZodError) {
        return apiError.importer("INVALID_INPUT", "Preview ID tidak valid.", zodErrorToDetails(error));
      }
      throw error;
    }

    const artifact = await loadRecipeImportArtifact(input.previewId, guard.admin.userId);
    const refreshed = await refreshRecipeImportArtifact(artifact);
    const saved = await replaceRecipeImportArtifact(refreshed, guard.admin.userId);
    const preview = recipeImportPreviewSchema.parse(saved);

    return successResponse(preview);
  } catch (error) {
    if (error instanceof RecipeImportError) return handleApiError(error);
    return handleApiError(error);
  }
}

export const POST = withApiLogging(postHandler);
