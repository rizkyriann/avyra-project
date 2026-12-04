// lib/utils/rate-limit.ts
import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { apiError } from "@/lib/utils/api-response";
import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";

// Upstash Redis REST client. Rate limit TIDAK aktif (fail-open) kalau env
// UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN belum diisi — supaya
// development tanpa Upstash tetap jalan. Lihat .env.example.
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

type Window = `${number} ${"ms" | "s" | "m" | "h" | "d"}` | `${number}${"ms" | "s" | "m" | "h" | "d"}`;

function createLimiter(max: number, window: Window, prefix: string): Ratelimit | null {
  if (!redisUrl || !redisToken) return null;
  const redis = new Redis({ url: redisUrl, token: redisToken });
  return new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(max, window), prefix });
}

// 5 percobaan / 15 menit per IP untuk credentials/admin login.
// Google OAuth tidak memakai limiter ini karena beberapa device dapat berbagi
// satu public IP melalui NAT.
export const credentialsRateLimit = createLimiter(5, "15 m", "rl:credentials");

// 5 import / menit per admin (CSV bulk upload).
export const importRateLimit = createLimiter(5, "1 m", "rl:import");

// Dedicated limiter for the expensive admin AI recipe preview flow. Unlike
// the legacy CSV limiter, this flow fails closed in production if Redis is down.
export const recipePreviewRateLimit = createLimiter(
  RECIPE_IMPORT_CONFIG.previewRateLimit.limit,
  RECIPE_IMPORT_CONFIG.previewRateLimit.window,
  "rl:recipe-preview",
);

const localPreviewAttempts = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real?.trim()) return real.trim();
  return null;
}

/**
 * Cek rate limit sebelum melanjutkan route handler.
 * Return null → boleh lanjut. Return NextResponse → request ditolak 429.
 *
 * Fail-open: kalau Upstash tidak dikonfigurasi atau error, request tetap
 * diloloskan (dengan log warning) supaya login/import tidak ikut mati.
 */
export async function checkRateLimit(
  limiter: Ratelimit | null,
  identifier: string,
): Promise<NextResponse | null> {
  if (!limiter) return null;

  try {
    const { success, reset } = await limiter.limit(identifier);
    if (!success) {
      const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
      const response = apiError.rateLimited();
      response.headers.set("Retry-After", String(retryAfter));
      return response;
    }
    return null;
  } catch (error) {
    console.error("[rate-limit] check failed, allowing request:", error);
    return null;
  }
}

export async function checkRecipePreviewRateLimit(identifier: string): Promise<NextResponse | null> {
  if (recipePreviewRateLimit) {
    try {
      const { success, reset } = await recipePreviewRateLimit.limit(identifier);
      if (!success) {
        const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
        const response = apiError.rateLimited();
        response.headers.set("Retry-After", String(retryAfter));
        return response;
      }
      return null;
    } catch {
      return apiError.importer("IMPORT_UNAVAILABLE", "Rate limit service sedang tidak tersedia.");
    }
  }

  if (process.env.NODE_ENV === "production") {
    return apiError.importer("IMPORT_UNAVAILABLE", "Rate limit service belum dikonfigurasi.");
  }

  const now = Date.now();
  const existing = localPreviewAttempts.get(identifier);
  if (!existing || existing.resetAt <= now) {
    localPreviewAttempts.set(identifier, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return null;
  }
  if (existing.count >= RECIPE_IMPORT_CONFIG.previewRateLimit.limit) {
    const response = apiError.rateLimited();
    response.headers.set("Retry-After", String(Math.max(1, Math.ceil((existing.resetAt - now) / 1000))));
    return response;
  }

  existing.count += 1;
  return null;
}
