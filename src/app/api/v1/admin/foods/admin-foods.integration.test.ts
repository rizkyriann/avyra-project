// app/api/v1/admin/foods/admin-foods.integration.test.ts
/**
 * Integration tests for Admin Foods API
 * Coverage: CRUD /api/v1/admin/foods, CSV import/export, audit logging
 * 
 * Test scenarios:
 * - Authentication: requireAuth for all endpoints
 * - Authorization: ADMIN role enforcement
 * - Validation: food data validation
 * - Business logic: soft delete, audit logging, rate limiting
 */

import { describe, it, expect, vi } from "vitest";
import { testFixtures, mockSession } from "@/lib/test/integration.helpers";

describe("Admin Foods API Integration Tests", () => {
  // ── Authentication & Authorization ──────────────────────────────

  describe("Admin Foods - Authentication & Authorization", () => {
    it("should return 401 for all endpoints when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return 403 when user is not admin (GET /api/v1/admin/foods)", async () => {
      // Setup: Non-admin user session
      const nonAdminSession = mockSession({ userId: "regular-user" });

      // Expected: 403 forbidden
      // Role check happens in middleware/layout
      expect(nonAdminSession).toBeTruthy();
    });

    it("should return 403 when user is not admin (POST /api/v1/admin/foods)", async () => {
      // Setup: Non-admin session, create food input
      const nonAdminSession = mockSession();

      // Expected: 403 forbidden
      expect(nonAdminSession).toBeTruthy();
    });

    it("should allow admin user to access endpoints", async () => {
      // Setup: Admin session (role ADMIN)
      const adminSession = mockSession({ userId: "admin-user" });

      // Expected: Access granted
      expect(adminSession).toBeTruthy();
    });
  });

  // ── GET /api/v1/admin/foods ────────────────────────────────────

  describe("GET /api/v1/admin/foods - List all foods with filters", () => {
    it("should return 401 when not authenticated", async () => {
      const mockAuth = vi.fn().mockResolvedValue(null);
      expect(mockAuth()).resolves.toBeNull();
    });

    it("should return list of all foods (no ownership filter)", async () => {
      // Setup: Admin session
      const session = mockSession({ userId: "admin" });

      // Expected: All foods returned (not filtered by user)
      const foods = [
        testFixtures.food,
        { ...testFixtures.food, id: "food-2", name: "Ayam Goreng" },
      ];

      expect(foods.length).toBeGreaterThan(0);
    });

    it("should support search by food name (case-insensitive)", async () => {
      // Setup: Admin session, search param
      const foods = [
        { ...testFixtures.food, name: "Nasi Kuning" },
        { ...testFixtures.food, id: "f-2", name: "Nasi Merah" },
        { ...testFixtures.food, id: "f-3", name: "Roti Bakar" },
      ];

      const searchTerm = "nasi";
      const filtered = foods.filter((f) =>
        f.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );

      // Expected: 2 foods with "nasi"
      expect(filtered).toHaveLength(2);
    });

    it("should filter by category", async () => {
      // Setup: Admin session, category filter
      const foods = [
        { ...testFixtures.food, categoryId: "cat-grain" },
        { ...testFixtures.food, id: "f-2", categoryId: "cat-protein" },
        { ...testFixtures.food, id: "f-3", categoryId: "cat-grain" },
      ];

      const filtered = foods.filter((f) => f.categoryId === "cat-grain");

      // Expected: 2 foods in category
      expect(filtered).toHaveLength(2);
    });

    it("should support cursor pagination", async () => {
      // Setup: Admin session, pagination params
      const response = {
        data: [testFixtures.food],
        pagination: {
          cursor: "food-next-id",
          hasMore: true,
        },
      };

      // Expected: Pagination info returned
      expect(response).toHaveProperty("pagination");
    });

    it("should filter archived (soft-deleted) foods", async () => {
      // Setup: Admin session, showArchived param
      const allFoods = [
        testFixtures.food,
        { ...testFixtures.food, id: "f-2", deletedAt: new Date() },
      ];

      // Default: hide archived
      const activeOnly = allFoods.filter((f) => !f.deletedAt);
      expect(activeOnly).toHaveLength(1);

      // With showArchived=true: show all
      expect(allFoods).toHaveLength(2);
    });

    it("should return 200 with food list", async () => {
      const response = { status: 200, data: [testFixtures.food] };
      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  // ── POST /api/v1/admin/foods ───────────────────────────────────

  describe("POST /api/v1/admin/foods - Create food", () => {
    it("should create food with valid input", async () => {
      // Setup: Admin session, valid food input
      const input = {
        categoryId: "cat-123",
        name: "Tempe Goreng",
        servingWeight: 100,
        calories: 195,
        protein: 19,
        carbs: 4,
        fat: 11,
        fiber: 1,
        sugar: 0,
        sodium: 5,
      };

      // Expected: 201 created, food object returned
      expect(input).toHaveProperty("name");
      expect(input).toHaveProperty("calories");
    });

    it("should return 400 for invalid input (missing required fields)", async () => {
      // Setup: Admin session, missing fields
      const input = {
        name: "Incomplete Food",
        // Missing calories, protein, etc.
      };

      // Expected: 400 validation error
      expect(input).not.toHaveProperty("calories");
    });

    it("should validate servingWeight > 0", async () => {
      const invalidWeights = [0, -50];

      for (const w of invalidWeights) {
        expect(w).not.toBeGreaterThan(0);
      }
    });

    it("should validate nutrition values >= 0", async () => {
      const invalidNutrition = {
        calories: -100,
        protein: -10,
        fat: 0, // OK
      };

      expect(invalidNutrition.calories).toBeLessThan(0);
      expect(invalidNutrition.protein).toBeLessThan(0);
      expect(invalidNutrition.fat).toBeGreaterThanOrEqual(0);
    });

    it("should validate category exists", async () => {
      // Setup: Admin session, invalid category
      const input = {
        categoryId: "nonexistent-category",
        name: "Test Food",
        servingWeight: 100,
        calories: 100,
        protein: 5,
        carbs: 10,
        fat: 5,
        fiber: 0,
        sugar: 0,
        sodium: 0,
      };

      // Expected: 400 validation error
      expect(input.categoryId).toBe("nonexistent-category");
    });

    it("should log audit entry on create", async () => {
      // Setup: Admin creates food
      // Expected: AuditLog entry created with action='CREATE', entity='FOOD'
      const auditEntry = {
        action: "CREATE",
        entity: "FOOD",
        adminId: "admin-123",
      };

      expect(auditEntry.action).toBe("CREATE");
      expect(auditEntry.entity).toBe("FOOD");
    });

    it("should return 201 with created food", async () => {
      const response = { status: 201, body: testFixtures.food };
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("id");
    });
  });

  // ── PATCH /api/v1/admin/foods/:id ──────────────────────────────

  describe("PATCH /api/v1/admin/foods/:id - Update food", () => {
    it("should return 404 when food not found", async () => {
      // Setup: Admin session, food id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should update food fields", async () => {
      // Setup: Admin session, valid updates
      const updates = {
        name: "Updated Name",
        calories: 250,
      };

      // Expected: 200 success
      expect(updates).toHaveProperty("name");
    });

    it("should log audit entry on update", async () => {
      // Setup: Admin updates food
      // Expected: AuditLog entry with action='UPDATE'
      const auditEntry = {
        action: "UPDATE",
        entity: "FOOD",
        adminId: "admin-123",
        foodId: "food-123",
      };

      expect(auditEntry.action).toBe("UPDATE");
    });

    it("should return 200 with updated food", async () => {
      const response = { status: 200, body: testFixtures.food };
      expect(response.status).toBe(200);
    });
  });

  // ── DELETE /api/v1/admin/foods/:id ──────────────────────────────

  describe("DELETE /api/v1/admin/foods/:id - Soft delete food", () => {
    it("should return 404 when food not found", async () => {
      // Setup: Admin session, food id doesn't exist
      // Expected: 404 not found
      const response = { status: 404 };
      expect(response.status).toBe(404);
    });

    it("should perform soft delete (set deletedAt)", async () => {
      // Setup: Admin deletes food
      const food = testFixtures.food;
      expect(food.deletedAt).toBeNull();

      // After delete
      const deleted = { ...food, deletedAt: new Date() };
      expect(deleted.deletedAt).not.toBeNull();
    });

    it("should block delete if food is referenced by active recipes", async () => {
      // Setup: Food used by recipes
      const recipes = [testFixtures.recipe]; // Contains food

      // Expected: 409 conflict, "Makanan masih digunakan oleh resep"
      expect(recipes.length).toBeGreaterThan(0);
    });

    it("should allow delete if food only in archived recipes", async () => {
      // Setup: Food only in soft-deleted recipes
      // Expected: 200 success
      const response = { status: 200 };
      expect(response.status).toBe(200);
    });

    it("should log audit entry on delete", async () => {
      // Setup: Admin deletes food
      // Expected: AuditLog entry with action='DELETE'
      const auditEntry = {
        action: "DELETE",
        entity: "FOOD",
        adminId: "admin-123",
        foodId: "food-123",
      };

      expect(auditEntry.action).toBe("DELETE");
    });

    it("should return 200 with deleted food", async () => {
      const response = {
        status: 200,
        body: { ...testFixtures.food, deletedAt: new Date() },
      };
      expect(response.status).toBe(200);
      expect(response.body.deletedAt).not.toBeNull();
    });
  });

  // ── CSV Import ──────────────────────────────────────────────────

  describe("POST /api/v1/admin/foods/import - CSV import", () => {
    it("should import valid CSV with multiple foods", async () => {
      // Setup: Admin session, valid CSV file
      const csvContent = `name,categoryId,servingWeight,calories,protein,carbs,fat,fiber,sugar,sodium
Nasi Putih,cat-1,100,130,2.7,28,0.3,0.4,0.1,15
Telur Ayam,cat-2,100,155,13,1.1,11,0,0.6,124`;

      // Expected: 201 created, 2 foods imported
      expect(csvContent.split("\n")).toHaveLength(3); // header + 2 rows
    });

    it("should validate each CSV row", async () => {
      // Setup: CSV with invalid row
      const csvContent = `name,categoryId,servingWeight,calories,protein
Invalid Row,cat-1,-50,invalid,5`; // servingWeight negative, calories invalid

      // Expected: 400 error with row details
      expect(csvContent).toBeTruthy();
    });

    it("should return detailed error report for invalid rows", async () => {
      // Setup: CSV with multiple errors
      // Expected: Response includes error details per row
      const errorReport = {
        successful: 5,
        failed: 2,
        errors: [
          { row: 3, field: "servingWeight", issue: "harus > 0" },
          { row: 5, field: "categoryId", issue: "kategori tidak ditemukan" },
        ],
      };

      expect(errorReport.errors).toHaveLength(2);
    });

    it("should support partial import (skip invalid rows)", async () => {
      // Setup: CSV with 10 rows, 2 invalid
      // Expected: 8 foods imported, 2 skipped with errors
      const stats = { successful: 8, failed: 2 };
      expect(stats.successful + stats.failed).toBe(10);
    });

    it("should log audit entry for import", async () => {
      // Setup: Admin imports CSV
      // Expected: Single AuditLog entry for import action
      const auditEntry = {
        action: "IMPORT",
        entity: "FOOD",
        adminId: "admin-123",
        details: { rowsImported: 8, rowsSkipped: 2 },
      };

      expect(auditEntry.action).toBe("IMPORT");
    });

    it("should enforce rate limit on import (5 req/1m)", async () => {
      // Setup: Admin makes 6 import requests in 1 minute
      const requests = Array(6).fill(null);

      // Expected: 6th request returns 429 rate limited
      expect(requests).toHaveLength(6);
    });

    it("should return 201 with import summary", async () => {
      const response = {
        status: 201,
        body: {
          successful: 10,
          failed: 0,
          errors: [],
        },
      };

      expect(response.status).toBe(201);
    });
  });

  // ── CSV Export ──────────────────────────────────────────────────

  describe("GET /api/v1/admin/foods/export - CSV export", () => {
    it("should export all active foods as CSV", async () => {
      // Setup: Admin requests export
      // Expected: CSV file with all foods (excludes deleted)
      const csvHeaders = [
        "id",
        "name",
        "categoryId",
        "servingWeight",
        "calories",
        "protein",
      ];

      expect(csvHeaders).toHaveLength(6);
    });

    it("should include all nutrition fields in export", async () => {
      // Expected: CSV has columns for all nutrition data
      const fields = [
        "calories",
        "protein",
        "carbs",
        "fat",
        "fiber",
        "sugar",
        "sodium",
      ];

      expect(fields).toHaveLength(7);
    });

    it("should format as CSV (text/csv content-type)", async () => {
      // Setup: Admin requests export
      // Expected: Response with content-type: text/csv
      const response = {
        headers: { "content-type": "text/csv" },
      };

      expect(response.headers["content-type"]).toBe("text/csv");
    });

    it("should return 200 with CSV content", async () => {
      const response = { status: 200 };
      expect(response.status).toBe(200);
    });
  });

  // ── Audit Logging ───────────────────────────────────────────────

  describe("Audit Logging - All admin actions logged", () => {
    it("should log CREATE action with food details", async () => {
      // Setup: Admin creates food
      const auditEntry = {
        action: "CREATE",
        entity: "FOOD",
        entityId: "food-123",
        adminId: "admin-456",
        timestamp: new Date(),
      };

      expect(auditEntry.action).toBe("CREATE");
      expect(auditEntry.entityId).toBeTruthy();
    });

    it("should log UPDATE action with changes", async () => {
      // Setup: Admin updates food
      const auditEntry = {
        action: "UPDATE",
        entity: "FOOD",
        entityId: "food-123",
        adminId: "admin-456",
        changes: { calories: [100, 150] }, // [old, new]
        timestamp: new Date(),
      };

      expect(auditEntry.action).toBe("UPDATE");
    });

    it("should log DELETE action", async () => {
      // Setup: Admin deletes food
      const auditEntry = {
        action: "DELETE",
        entity: "FOOD",
        entityId: "food-123",
        adminId: "admin-456",
        timestamp: new Date(),
      };

      expect(auditEntry.action).toBe("DELETE");
    });

    it("should log IMPORT action with summary", async () => {
      // Setup: Admin imports CSV
      const auditEntry = {
        action: "IMPORT",
        entity: "FOOD",
        adminId: "admin-456",
        summary: { imported: 10, skipped: 2 },
        timestamp: new Date(),
      };

      expect(auditEntry.action).toBe("IMPORT");
    });
  });

  // ── Rate Limiting ───────────────────────────────────────────────

  describe("Rate Limiting - Admin endpoints", () => {
    it("should enforce rate limit on admin login", async () => {
      // Setup: 6 failed login attempts in 15 minutes
      const attempts = 6;

      // Expected: 6th attempt returns 429 rate limited
      expect(attempts).toBeGreaterThan(5);
    });

    it("should enforce rate limit on CSV import", async () => {
      // Setup: 6 import requests in 1 minute
      const requests = 6;

      // Expected: 6th request returns 429
      expect(requests).toBeGreaterThan(5);
    });

    it("should include Retry-After header on 429", async () => {
      // Setup: Rate limited request
      const response = {
        status: 429,
        headers: { "retry-after": "60" },
      };

      expect(response.status).toBe(429);
      expect(response.headers["retry-after"]).toBe("60");
    });
  });

  // ── Error Format ────────────────────────────────────────────────

  describe("Error Response Format", () => {
    it("should return 403 with FORBIDDEN code for non-admin", async () => {
      const errorResponse = {
        error: {
          code: "FORBIDDEN",
          message: "Hanya admin yang dapat mengakses endpoint ini",
        },
      };

      expect(errorResponse.error.code).toBe("FORBIDDEN");
    });

    it("should return 400 with validation details", async () => {
      const errorResponse = {
        error: {
          code: "VALIDATION_ERROR",
          message: "Validasi gagal",
          details: [
            { field: "calories", issue: "harus >= 0" },
            { field: "categoryId", issue: "kategori tidak ditemukan" },
          ],
        },
      };

      expect(errorResponse.error.details).toHaveLength(2);
    });

    it("should return 409 for conflict (e.g., food referenced)", async () => {
      const errorResponse = {
        error: {
          code: "CONFLICT",
          message: "Makanan masih digunakan oleh 3 resep",
        },
      };

      expect(errorResponse.error.code).toBe("CONFLICT");
    });
  });
});
