// lib/test/integration.helpers.ts
/**
 * Integration test helpers untuk API routes.
 * Mocks Prisma, auth session, dan menyediakan fixtures untuk testing.
 */

import { vi } from "vitest";
import type { NextResponse } from "next/server";
import { NextRequest } from "next/server";

export interface MockSession {
  userId: string;
  email: string;
  name: string;
  image?: string;
}

export interface MockRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: Record<string, any>;
  headers?: Record<string, string>;
  searchParams?: Record<string, string>;
}

/**
 * Create mock NextRequest dengan session
 */
export function createMockRequest(
  path: string = "/api/v1/test",
  options: MockRequestOptions = {},
): NextRequest {
  const url = new URL(path, "http://localhost:3000");

  // Add search params
  if (options.searchParams) {
    Object.entries(options.searchParams).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }

  const request = new NextRequest(url, {
    method: options.method || "GET",
    headers: new Headers({
      "Content-Type": "application/json",
      ...options.headers,
    }),
  });

  // Mock body jika ada
  if (options.body) {
    Object.defineProperty(request, "json", {
      value: async () => options.body,
    });
  }

  return request;
}

/**
 * Mock session untuk requireAuth()
 */
export function mockSession(overrides?: Partial<MockSession>): MockSession {
  return {
    userId: "user-123",
    email: "test@example.com",
    name: "Test User",
    ...overrides,
  };
}

/**
 * Test fixtures untuk common data
 */
export const testFixtures = {
  profile: {
    id: "profile-123",
    userId: "user-123",
    name: "Child 1",
    photoUrl: null,
    gender: "MALE" as const,
    birthDate: new Date("2015-01-15"),
    heightCm: 135,
    weightKg: 35,
    activityLevel: "MODERATE" as const,
    isSelf: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  },

  food: {
    id: "food-123",
    categoryId: "cat-123",
    name: "Nasi Kuning",
    description: "Nasi kuning dengan turmeric",
    servingWeight: 100,
    calories: 180,
    protein: 4,
    carbs: 35,
    fat: 2.5,
    fiber: 0.5,
    sugar: 0,
    sodium: 400,
    photoUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  },

  recipe: {
    id: "recipe-123",
    userId: "user-123",
    name: "Chicken Rice",
    description: "Simple chicken and rice",
    photoUrl: null,
    totalServings: 4,
    cookedWeightGrams: null,
    caloriesPerServe: 400,
    proteinPerServe: 30,
    carbsPerServe: 45,
    fatPerServe: 10,
    fiberPerServe: 1,
    sugarPerServe: 0,
    sodiumPerServe: 500,
    caloriesPer100g: 150,
    proteinPer100g: 11.25,
    carbsPer100g: 16.87,
    fatPer100g: 3.75,
    fiberPer100g: 0.375,
    sugarPer100g: 0,
    sodiumPer100g: 187.5,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  },

  mealLog: {
    id: "meallog-123",
    profileId: "profile-123",
    date: new Date("2026-08-04"),
    mealType: "BREAKFAST" as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  },

  mealItem: {
    id: "mealitem-123",
    mealLogId: "meallog-123",
    foodId: "food-123",
    recipeId: null,
    quantityGrams: 100,
    calories: 180,
    protein: 4,
    carbs: 35,
    fat: 2.5,
    fiber: 0.5,
    sugar: 0,
    sodium: 400,
    createdAt: new Date(),
  },
};

/**
 * Helper untuk extract response body dari NextResponse
 */
export async function getResponseBody(response: Response | NextResponse): Promise<any> {
  const cloned = response.clone();
  return cloned.json();
}

/**
 * Helper untuk assert response status
 */
export function assertStatus(response: Response | NextResponse, expected: number): void {
  if (response.status !== expected) {
    throw new Error(`Expected status ${expected}, got ${response.status}`);
  }
}
