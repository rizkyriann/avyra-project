// lib/auth/require-auth.ts
import { auth } from "@/lib/auth/auth";
import { apiError } from "@/lib/utils/api-response";

/**
 * Shared per-route auth helper — PRD Section 19:
 * "All /api/v1/* routes require a valid JWT ... re-validated per-route
 * via a shared requireAuth() helper."
 *
 * proxy.ts bukan satu-satunya lapisan authz (anjuran Next 16) — setiap
 * route handler WAJIB memanggil helper ini sendiri.
 *
 * Return session yang sudah dijamin punya user.id, atau null kalau
 * tidak login — route handler tinggal balas apiError.unauthorized().
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    userId: session.user.id,
    role: session.user.role,
    session,
  };
}

/**
 * Untuk /api/v1/admin/* — PRD Section 19: "requires session.role ===
 * 'ADMIN', checked in a dedicated requireAdmin() helper."
 * Return null kalau tidak login ATAU bukan admin; route handler
 * bedakan sendiri via requireAuth() kalau perlu 401 vs 403.
 */
export async function requireAdmin() {
  const authed = await requireAuth();
  if (!authed || authed.role !== "ADMIN") return null;
  return authed;
}

/**
 * Guard siap pakai untuk route handler /api/v1/admin/*: bedakan
 * 401 (belum login) vs 403 (login tapi bukan ADMIN) — PRD Section 19.
 * Pemakaian:
 *   const guard = await adminGuard();
 *   if (guard.error) return guard.error;
 *   guard.admin.userId // ...
 */
export async function adminGuard() {
  const authed = await requireAuth();
  if (!authed) {
    return { error: apiError.unauthorized(), admin: null } as const;
  }
  if (authed.role !== "ADMIN") {
    return { error: apiError.forbidden("Akses khusus admin."), admin: null } as const;
  }
  return { error: null, admin: authed } as const;
}
