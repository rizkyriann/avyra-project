import type { NextRequest } from "next/server";
import { withApiLogging } from "@/lib/utils/logger";
import { z } from "zod";

import { adminGuard } from "@/lib/auth/require-auth";
import { prisma } from "@/lib/db/prisma";
import { isValidDateOnly, startOfNextUtcDay, startOfUtcDay } from "@/lib/utils/date";
import { handleApiError, paginatedResponse } from "@/lib/utils/api-response";

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD")
  .refine(isValidDateOnly, "Tanggal tidak valid");

const auditLogQuerySchema = z
  .object({
    action: z.enum(["CREATE", "UPDATE", "DELETE", "IMPORT"]).optional(),
    entityType: z.enum(["Food", "FoodCategory"]).optional(),
    adminId: z.string().optional(),
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .superRefine((query, context) => {
    if (query.from && query.to && query.from > query.to) {
      context.addIssue({
        code: "custom",
        path: ["to"],
        message: "Tanggal akhir harus sama atau setelah tanggal mulai",
      });
    }
  });

/**
 * GET /api/v1/admin/audit-logs?action=&entityType=&adminId=&from=&to=&cursor=&limit=
 * List audit logs with filters and pagination (read-only)
 * Task 2.2.6
 */
async function getHandler(request: NextRequest) {
  try {
    const guard = await adminGuard();
    if (guard.error) return guard.error;

    const query = auditLogQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

    const createdAt =
      query.from || query.to
        ? {
            ...(query.from ? { gte: startOfUtcDay(query.from) } : {}),
            ...(query.to ? { lt: startOfNextUtcDay(query.to) } : {}),
          }
        : undefined;

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(query.action ? { action: query.action } : {}),
        ...(query.entityType ? { entityType: query.entityType } : {}),
        ...(query.adminId ? { adminId: query.adminId } : {}),
        ...(createdAt ? { createdAt } : {}),
      },
      include: {
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = logs.length > query.limit;
    const data = hasMore ? logs.slice(0, query.limit) : logs;

    return paginatedResponse(data, {
      nextCursor: hasMore ? data[data.length - 1].id : null,
      hasMore,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const GET = withApiLogging(getHandler);
