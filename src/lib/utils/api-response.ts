// lib/utils/api-response.ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { NutritionCalculationError } from "../services/nutrition";
import { GoalCalculationError } from "../services/goals";
import { RecipeImportError } from "../services/recipe-import-errors";

/**
 * Standard API response envelope — PRD Section 19.
 * Semua route handler di app/api/v1/** WAJIB pakai helper di file ini
 * (bukan NextResponse.json() manual) supaya bentuk response konsisten
 * di seluruh API, termasuk untuk dikonsumsi mobile app nanti (V4/V5).
 */

// ── Error codes & status mapping (PRD Section 19) ──────────────────

export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INVALID_INPUT",
  "URL_BLOCKED",
  "SOURCE_REVIEW_REQUIRED",
  "AI_CONFIGURATION",
  "AI_INVALID_OUTPUT",
  "AI_TIMEOUT",
  "AI_RATE_LIMITED",
  "IMPORT_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

const ERROR_STATUS_MAP: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INVALID_INPUT: 400,
  URL_BLOCKED: 400,
  SOURCE_REVIEW_REQUIRED: 422,
  AI_CONFIGURATION: 500,
  AI_INVALID_OUTPUT: 502,
  AI_TIMEOUT: 504,
  AI_RATE_LIMITED: 429,
  IMPORT_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

export interface ApiErrorDetail {
  field: string;
  issue: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
  };
}

// ── Pagination envelope (PRD Section 19) ───────────────────────────

export interface ApiPagination {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ApiPaginatedBody<T> {
  data: T[];
  pagination: ApiPagination;
}

// ── Success responses ────────────────────────────────────────────

/**
 * Response sukses generik. `status` default 200 — pakai 201 untuk
 * create, 204 tidak berlaku di sini (kita selalu balikin body, bahkan
 * untuk delete — lihat noContentResponse kalau benar-benar butuh 204).
 */
export function successResponse<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function createdResponse<T>(data: T): NextResponse<T> {
  return successResponse(data, 201);
}

/** Dipakai untuk endpoint list dengan cursor pagination (PRD Section 19). */
export function paginatedResponse<T>(
  data: T[],
  pagination: ApiPagination,
): NextResponse<ApiPaginatedBody<T>> {
  return NextResponse.json({ data, pagination }, { status: 200 });
}

// ── Error responses ──────────────────────────────────────────────

export function errorResponse(
  code: ApiErrorCode,
  message: string,
  details?: ApiErrorDetail[],
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status: ERROR_STATUS_MAP[code] },
  );
}

// Shortcut per code — dipakai di route handler supaya tidak perlu
// mengetik nama code berulang-ulang.
export const apiError = {
  validation: (message: string, details?: ApiErrorDetail[]) =>
    errorResponse("VALIDATION_ERROR", message, details),
  unauthorized: (message = "Anda harus login untuk mengakses ini") =>
    errorResponse("UNAUTHORIZED", message),
  forbidden: (message = "Anda tidak punya akses untuk aksi ini") =>
    errorResponse("FORBIDDEN", message),
  notFound: (message = "Data tidak ditemukan") => errorResponse("NOT_FOUND", message),
  conflict: (message: string, details?: ApiErrorDetail[]) =>
    errorResponse("CONFLICT", message, details),
  rateLimited: (message = "Terlalu banyak permintaan, coba lagi nanti") =>
    errorResponse("RATE_LIMITED", message),
  importer: (
    code: Extract<
      ApiErrorCode,
      | "INVALID_INPUT"
      | "URL_BLOCKED"
      | "SOURCE_REVIEW_REQUIRED"
      | "AI_CONFIGURATION"
      | "AI_INVALID_OUTPUT"
      | "AI_TIMEOUT"
      | "AI_RATE_LIMITED"
      | "IMPORT_UNAVAILABLE"
    >,
    message: string,
    details?: ApiErrorDetail[],
  ) => errorResponse(code, message, details),
  internal: (message = "Terjadi kesalahan pada server") => errorResponse("INTERNAL_ERROR", message),
};

// ── ZodError → ApiErrorDetail[] ────────────────────────────────────

/**
 * Konversi ZodError jadi field-level details sesuai contoh format PRD
 * Section 19: [{ field: "weightGrams", issue: "Must be greater than 0" }]
 */
export function zodErrorToDetails(error: ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    issue: issue.message,
  }));
}

// ── Centralized error handler ───────────────────────────────────────

/**
 * Satu pintu keluar untuk `catch` block di setiap route handler.
 * Memetakan error yang dikenal (Zod, Prisma, NutritionCalculationError)
 * ke response yang sesuai, dan fallback ke INTERNAL_ERROR untuk error
 * tak terduga — supaya stack trace mentah TIDAK PERNAH bocor ke client
 * (PRD Section 22: "user-facing errors always actionable, never raw
 * stack traces").
 *
 * Pemakaian di route handler:
 *   try {
 *     ...
 *   } catch (error) {
 *     return handleApiError(error);
 *   }
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof RecipeImportError) {
    return apiError.importer(error.code, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return apiError.validation("Satu atau lebih field tidak valid.", zodErrorToDetails(error));
  }

  if (error instanceof NutritionCalculationError) {
    return apiError.validation(error.message);
  }

  if (error instanceof GoalCalculationError) {
    return apiError.validation(error.message);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": {
        // Unique constraint violation — mis. nama FoodCategory duplikat.
        const target = Array.isArray(error.meta?.target)
          ? (error.meta?.target as string[]).join(", ")
          : "field";
        return apiError.conflict(`Data dengan ${target} tersebut sudah ada.`);
      }
      case "P2025":
        // Record not found (mis. update/delete ID yang tidak ada).
        return apiError.notFound();
      case "P2003":
        // Foreign key constraint violation — mis. categoryId tidak ada.
        return apiError.validation("Referensi data tidak valid.");
      default:
        break;
    }
  }

  // Error tak terduga — log detail lengkap ke server, tapi jangan
  // pernah kirim error.message mentah ke client.
  console.error("[api] Unhandled error:", error);
  return apiError.internal();
}

// ── No-content helper (opsional, untuk kasus tertentu) ─────────────

export function noContentResponse(): NextResponse<null> {
  return new NextResponse(null, { status: 204 });
}
