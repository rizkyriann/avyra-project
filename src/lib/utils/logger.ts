// lib/utils/logger.ts
import { NextRequest } from "next/server";
import { jwtVerify } from "jose";

interface LogEntry {
  requestId: string;
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  userId: string | null;
}

/**
 * Mencetak satu baris structured log (JSON) untuk satu request — bisa
 * di-grep langsung di Vercel function logs. Level diturunkan dari status:
 * 5xx=error, 4xx=warn, else info. (Task 3.3.3)
 */
export function logRequest(entry: LogEntry) {
  const level =
    entry.status >= 500 ? "error" : entry.status >= 400 ? "warn" : "info";
  console.log(
    JSON.stringify({
      level,
      timestamp: new Date().toISOString(),
      ...entry,
    }),
  );
}

// Session cookie Auth.js v5 (JWT strategy). Mendukung prefix secure
// (__Secure-) dan legacy (next-auth.*).
const SESSION_COOKIES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token",
];

async function getUserId(request: NextRequest | undefined): Promise<string | null> {
  if (!request) return null;
  const token = SESSION_COOKIES.map((name) => request.cookies.get(name)?.value).find(Boolean);
  if (!token) return null;

  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!secret) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return (payload.sub as string | undefined) ?? null;
  } catch {
    return null;
  }
}

/**
 * Wrapper route handler: generate requestId, set header `x-request-id`,
 * catat status + latency, dan ekstrak userId dari session cookie. Kalau
 * handler throw, log status 500 lalu rethrow supaya handleApiError tetap
 * jalan. Dipakai di semua route handler di app/api/**.
 */
export function withApiLogging<Args extends unknown[], R extends Response>(
  handler: (...args: Args) => Promise<R>,
): (...args: Args) => Promise<R> {
  return async (...args: Args): Promise<R> => {
    const request = args[0] as NextRequest | undefined;
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();

    const path = request?.nextUrl?.pathname ?? request?.url ?? "unknown";
    const method = request?.method ?? "UNKNOWN";

    try {
      const response = await handler(...args);
      logRequest({
        requestId,
        method,
        path,
        status: response.status,
        latencyMs: Date.now() - startedAt,
        userId: await getUserId(request),
      });
      response.headers.set("x-request-id", requestId);
      return response;
    } catch (error) {
      logRequest({
        requestId,
        method,
        path,
        status: 500,
        latencyMs: Date.now() - startedAt,
        userId: await getUserId(request),
      });
      console.error(`[api] ${requestId} unhandled error:`, error);
      throw error;
    }
  };
}
