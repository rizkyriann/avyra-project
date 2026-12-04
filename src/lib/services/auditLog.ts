// lib/services/auditLog.ts
import { prisma } from "@/lib/db/prisma";

/**
 * Audit Log Service — PRD Section 16:
 * "audit log tercatat otomatis di setiap create/update/delete"
 *
 * Task 2.2.4: Track admin actions pada Food & FoodCategory
 */

export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "IMPORT";
export type AuditEntityType = "Food" | "FoodCategory" | "Recipe";

export interface AuditLogInput {
  adminId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  diff?: Record<string, any>; // Changed fields (untuk UPDATE)
}

/**
 * Record audit log untuk admin action
 * Dipanggil otomatis setelah create/update/delete food atau category
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: input.adminId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        diff: input.diff ?? undefined,
      },
    });
  } catch (error) {
    // Log error tapi jangan fail-stop: audit log error tidak boleh
    // block operasi utama (create/update/delete food tetap berhasil)
    console.error("[AuditLog] Failed to record:", error);
    // Could send to error tracking service (Sentry, etc)
  }
}

/**
 * Helper: Generate diff untuk UPDATE action
 * Compare old values vs new values, return hanya yang berubah
 */
export function generateDiff(
  oldValues: Record<string, any>,
  newValues: Record<string, any>,
): Record<string, { old: any; new: any }> {
  const diff: Record<string, { old: any; new: any }> = {};

  // Check all keys di newValues (bisa ada key baru)
  for (const key of Object.keys(newValues)) {
    const oldVal = oldValues[key];
    const newVal = newValues[key];

    // Skip jika value tidak berubah
    if (oldVal === newVal) continue;

    // Record perubahan
    diff[key] = { old: oldVal, new: newVal };
  }

  return diff;
}

/**
 * Helper untuk extract relevant fields untuk audit log
 * Jangan log password atau sensitive fields
 */
export function sanitizeForAudit(data: Record<string, any>): Record<string, any> {
  const sanitized = { ...data };

  // Remove sensitive fields if any
  delete sanitized.password;
  delete sanitized.secret;
  delete sanitized.token;

  return sanitized;
}
