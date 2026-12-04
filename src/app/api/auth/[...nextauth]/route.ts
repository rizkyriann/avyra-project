import { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { handlers } from "@/lib/auth/auth"; // Referring to the auth.ts we just created
import {
  checkRateLimit,
  credentialsRateLimit,
  getClientIp,
} from "@/lib/utils/rate-limit";

// Rate limit credentials/admin POST per IP. Google OAuth start tidak dibatasi
// di sini karena device berbeda dapat berbagi public IP yang sama.
async function postHandler(request: NextRequest) {
  const isGoogleOAuthStart = request.nextUrl.pathname.endsWith("/signin/google");
  const clientIp = getClientIp(request);

  if (!isGoogleOAuthStart && clientIp) {
    const limited = await checkRateLimit(credentialsRateLimit, clientIp);
    if (limited) return limited;
  }

  return handlers.POST(request);
}

export const GET = withApiLogging(handlers.GET);
export const POST = withApiLogging(postHandler);
