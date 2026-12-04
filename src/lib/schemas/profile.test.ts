import { describe, expect, it } from "vitest";
import { createProfileSchema } from "./profile";
import { getAppDateOnly, getLatestValidBirthDate } from "@/lib/utils/date";

describe("profile schema", () => {
  it("rejects today as a birth date", () => {
    const result = createProfileSchema.safeParse({
      name: "Test User",
      birthDate: getAppDateOnly(),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({ message: "Usia minimal 1 tahun" }),
      );
    }
  });

  it("accepts a birth date before today", () => {
    const result = createProfileSchema.safeParse({
      name: "Test User",
      birthDate: getLatestValidBirthDate(),
    });

    expect(result.success).toBe(true);
  });
});
