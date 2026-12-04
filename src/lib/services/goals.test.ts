// lib/services/goals.test.ts
import { describe, it, expect } from "vitest";
import {
  calculateBMR,
  calculateTDEE,
  calculateMacros,
  suggestGoal,
  type SuggestedGoal,
} from "./goals";

describe("Goals Service", () => {
  // ── Test: calculateBMR ───────────────────────────────────────────
  describe("calculateBMR - Basal Metabolic Rate", () => {
    it("should calculate BMR for MALE (Mifflin-St Jeor formula)", () => {
      // Male: 70kg, 175cm, 30 years
      // BMR = 10*70 + 6.25*175 - 5*30 + 5 = 700 + 1093.75 - 150 + 5 = 1648.75
      const result = calculateBMR("MALE", 70, 175, 30);
      expect(result).toBe(1648.8); // rounded to 1 decimal
    });

    it("should calculate BMR for FEMALE (Mifflin-St Jeor formula)", () => {
      // Female: 65kg, 165cm, 25 years
      // BMR = 10*65 + 6.25*165 - 5*25 - 161 = 650 + 1031.25 - 125 - 161 = 1395.25
      const result = calculateBMR("FEMALE", 65, 165, 25);
      expect(result).toBe(1395.3); // rounded to 1 decimal
    });

    it("should calculate BMR for UNSPECIFIED (average of MALE and FEMALE)", () => {
      // Unspecified: use average of male and female formulas
      const maleBase = 10 * 70 + 6.25 * 175 - 5 * 30 + 5;
      const femaleBase = 10 * 70 + 6.25 * 175 - 5 * 30 - 161;
      const expected = Math.round(((maleBase + femaleBase) / 2) * 10) / 10;

      const result = calculateBMR("UNSPECIFIED", 70, 175, 30);
      expect(result).toBe(expected);
    });

    it("should handle child (10 years old)", () => {
      const result = calculateBMR("MALE", 30, 135, 10);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeGreaterThan(800); // Child BMR
    });

    it("should handle elderly (80 years old)", () => {
      const result = calculateBMR("FEMALE", 60, 160, 80);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(1500);
    });

    it("should throw error for zero weight", () => {
      expect(() => calculateBMR("MALE", 0, 175, 30)).toThrow(
        "Weight, height, dan age harus lebih dari 0",
      );
    });

    it("should throw error for negative height", () => {
      expect(() => calculateBMR("FEMALE", 65, -165, 25)).toThrow(
        "Weight, height, dan age harus lebih dari 0",
      );
    });

    it("should throw error for zero age", () => {
      expect(() => calculateBMR("MALE", 70, 175, 0)).toThrow(
        "Weight, height, dan age harus lebih dari 0",
      );
    });

    it("should throw error for negative weight", () => {
      expect(() => calculateBMR("FEMALE", -65, 165, 25)).toThrow(
        "Weight, height, dan age harus lebih dari 0",
      );
    });

    it("should round result to 1 decimal place", () => {
      const result = calculateBMR("MALE", 75.5, 178.3, 28);
      const decimalPlaces = (result.toString().split(".")[1] || "").length;
      expect(decimalPlaces).toBeLessThanOrEqual(1);
    });
  });

  // ── Test: calculateTDEE ──────────────────────────────────────────
  describe("calculateTDEE - Total Daily Energy Expenditure", () => {
    const baseBMR = 1650; // Reference BMR value

    it("should calculate TDEE for LIGHT activity level", () => {
      const result = calculateTDEE(baseBMR, "LIGHT");
      const expected = Math.round(baseBMR * 1.375 * 10) / 10;
      expect(result).toBe(expected);
    });

    it("should calculate TDEE for MODERATE activity level", () => {
      const result = calculateTDEE(baseBMR, "MODERATE");
      expect(result).toBe(Math.round(baseBMR * 1.55 * 10) / 10);
      expect(result).toBe(2557.5); // 1650 * 1.55
    });

    it("should calculate TDEE for ACTIVE activity level", () => {
      const result = calculateTDEE(baseBMR, "ACTIVE");
      expect(result).toBe(Math.round(baseBMR * 1.725 * 10) / 10);
      expect(result).toBe(2846.3); // 1650 * 1.725
    });

    it("should calculate TDEE for VERY_ACTIVE activity level", () => {
      const result = calculateTDEE(baseBMR, "VERY_ACTIVE");
      expect(result).toBe(Math.round(baseBMR * 1.9 * 10) / 10);
      expect(result).toBe(3135); // 1650 * 1.9
    });

    it("should use MODERATE as default for unknown activity level", () => {
      const result = calculateTDEE(baseBMR, "UNKNOWN");
      expect(result).toBe(Math.round(baseBMR * 1.55 * 10) / 10);
    });

    it("should handle very low BMR", () => {
      const result = calculateTDEE(1000, "LIGHT");
      expect(result).toBe(Math.round(1000 * 1.375 * 10) / 10);
    });

    it("should handle very high BMR", () => {
      const result = calculateTDEE(3000, "VERY_ACTIVE");
      expect(result).toBe(Math.round(3000 * 1.9 * 10) / 10);
    });

    it("should round result to 1 decimal place", () => {
      const result = calculateTDEE(1337.7, "MODERATE");
      const decimalPlaces = (result.toString().split(".")[1] || "").length;
      expect(decimalPlaces).toBeLessThanOrEqual(1);
    });
  });

  // ── Test: calculateMacros ────────────────────────────────────────
  describe("calculateMacros - Macro distribution", () => {
    it("should calculate macros for MAINTAIN objective (no adjustment)", () => {
      const result = calculateMacros(2000, "MAINTAIN");

      expect(result.calories).toBe(2000);
      expect(result.protein).toBe(150); // 2000 * 0.3 / 4
      expect(result.carbs).toBe(200); // 2000 * 0.4 / 4
      expect(result.fat).toBe(67); // 2000 * 0.3 / 9 ≈ 66.67 → 67
      expect(result.objective).toBe("MAINTAIN");
    });

    it("should calculate macros for LOSE objective (500 cal deficit)", () => {
      const result = calculateMacros(2000, "LOSE");

      expect(result.calories).toBe(1500); // 2000 - 500
      expect(result.protein).toBe(113); // 1500 * 0.3 / 4 = 112.5 → 113 (rounded)
      expect(result.carbs).toBe(150); // 1500 * 0.4 / 4
      expect(result.fat).toBe(50); // 1500 * 0.3 / 9 ≈ 50
      expect(result.objective).toBe("LOSE");
    });

    it("should calculate macros for GAIN objective (300 cal surplus)", () => {
      const result = calculateMacros(2000, "GAIN");

      expect(result.calories).toBe(2300); // 2000 + 300
      expect(result.protein).toBe(173); // 2300 * 0.3 / 4 = 172.5 → 173 (rounded)
      expect(result.carbs).toBe(230); // 2300 * 0.4 / 4
      expect(result.fat).toBe(77); // 2300 * 0.3 / 9 ≈ 76.67 → 77
      expect(result.objective).toBe("GAIN");
    });

    it("should maintain macro ratio distribution (30% protein, 40% carbs, 30% fat)", () => {
      const result = calculateMacros(2000, "MAINTAIN");

      // Approximate check (rounding may cause small deviation)
      const proteinCals = result.protein * 4; // 4 kcal/g
      const carbsCals = result.carbs * 4; // 4 kcal/g
      const fatCals = result.fat * 9; // 9 kcal/g
      const totalCals = proteinCals + carbsCals + fatCals;

      // Allow small rounding deviation (±5 cal)
      expect(totalCals).toBeGreaterThanOrEqual(1995);
      expect(totalCals).toBeLessThanOrEqual(2005);
    });

    it("should handle very low TDEE (1000 cal)", () => {
      const result = calculateMacros(1000, "MAINTAIN");

      expect(result.calories).toBe(1000);
      expect(result.protein).toBeGreaterThan(0);
      expect(result.carbs).toBeGreaterThan(0);
      expect(result.fat).toBeGreaterThan(0);
    });

    it("should handle very high TDEE (4000 cal)", () => {
      const result = calculateMacros(4000, "MAINTAIN");

      expect(result.calories).toBe(4000);
      expect(result.protein).toBe(300);
      expect(result.carbs).toBe(400);
      expect(result.fat).toBe(133); // 4000 * 0.3 / 9 ≈ 133.33 → 133
    });

    it("should round calories to integer", () => {
      const result = calculateMacros(2333, "MAINTAIN");
      expect(Number.isInteger(result.calories)).toBe(true);
    });

    it("should round protein to integer", () => {
      const result = calculateMacros(1999, "MAINTAIN");
      expect(Number.isInteger(result.protein)).toBe(true);
    });

    it("should round carbs to integer", () => {
      const result = calculateMacros(2222, "MAINTAIN");
      expect(Number.isInteger(result.carbs)).toBe(true);
    });

    it("should round fat to integer", () => {
      const result = calculateMacros(1888, "MAINTAIN");
      expect(Number.isInteger(result.fat)).toBe(true);
    });
  });

  // ── Test: suggestGoal ────────────────────────────────────────────
  describe("suggestGoal - Auto-suggest nutrition goal", () => {
    const validProfile = {
      gender: "MALE",
      birthDate: new Date("2000-01-15"), // ~24 years old
      heightCm: 175,
      weightKg: 70,
      activityLevel: "MODERATE",
    };

    it("should suggest goal for valid complete profile (MAINTAIN)", () => {
      const result = suggestGoal(validProfile, "MAINTAIN");

      expect(result).toHaveProperty("calories");
      expect(result).toHaveProperty("protein");
      expect(result).toHaveProperty("carbs");
      expect(result).toHaveProperty("fat");
      expect(result).toHaveProperty("objective");
      expect(result.objective).toBe("MAINTAIN");
      expect(result.calories).toBeGreaterThan(0);
    });

    it("should suggest goal for LOSE objective", () => {
      const result = suggestGoal(validProfile, "LOSE");

      expect(result.objective).toBe("LOSE");
      expect(result.calories).toBeGreaterThan(0);
    });

    it("should suggest goal for GAIN objective", () => {
      const result = suggestGoal(validProfile, "GAIN");

      expect(result.objective).toBe("GAIN");
      expect(result.calories).toBeGreaterThan(0);
    });

    it("should throw error if gender is missing", () => {
      const profile = { ...validProfile, gender: undefined };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: gender. Update profile dulu.",
      );
    });

    it("should throw error if birthDate is missing", () => {
      const profile = { ...validProfile, birthDate: null };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: birthDate. Update profile dulu.",
      );
    });

    it("should throw error if heightCm is missing", () => {
      const profile = { ...validProfile, heightCm: null };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: heightCm. Update profile dulu.",
      );
    });

    it("should throw error if heightCm is zero", () => {
      const profile = { ...validProfile, heightCm: 0 };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: heightCm. Update profile dulu.",
      );
    });

    it("should throw error if heightCm is negative", () => {
      const profile = { ...validProfile, heightCm: -165 };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: heightCm. Update profile dulu.",
      );
    });

    it("should throw error if weightKg is missing", () => {
      const profile = { ...validProfile, weightKg: null };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: weightKg. Update profile dulu.",
      );
    });

    it("should throw error if weightKg is zero", () => {
      const profile = { ...validProfile, weightKg: 0 };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: weightKg. Update profile dulu.",
      );
    });

    it("should throw error if weightKg is negative", () => {
      const profile = { ...validProfile, weightKg: -70 };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: weightKg. Update profile dulu.",
      );
    });

    it("should throw error if activityLevel is missing", () => {
      const profile = { ...validProfile, activityLevel: undefined };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: activityLevel. Update profile dulu.",
      );
    });

    it("should throw error if gender is UNSPECIFIED", () => {
      const profile = { ...validProfile, gender: "UNSPECIFIED" };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: gender. Update profile dulu.",
      );
    });

    it("should throw error with multiple missing fields", () => {
      const profile = {
        gender: undefined,
        birthDate: null,
        heightCm: null,
        weightKg: null,
        activityLevel: undefined,
      };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: gender, birthDate, heightCm, weightKg, activityLevel. Update profile dulu.",
      );
    });

    it("should include complete error message format", () => {
      const profile = { ...validProfile, heightCm: null };
      expect(() => suggestGoal(profile, "MAINTAIN")).toThrow(
        "Tidak bisa suggest goal — data incomplete: heightCm. Update profile dulu.",
      );
    });

    it("should suggest goal for child (10 years old)", () => {
      const childProfile = {
        gender: "MALE",
        birthDate: new Date(new Date().getFullYear() - 10, 0, 15),
        heightCm: 135,
        weightKg: 30,
        activityLevel: "ACTIVE",
      };

      const result = suggestGoal(childProfile, "MAINTAIN");
      expect(result.calories).toBeGreaterThan(0);
      expect(result.calories).toBeLessThan(2000); // Child typically lower
    });

    it("should suggest goal for elderly (80 years old)", () => {
      const elderlyProfile = {
        gender: "FEMALE",
        birthDate: new Date(new Date().getFullYear() - 80, 0, 15),
        heightCm: 160,
        weightKg: 60,
        activityLevel: "LIGHT",
      };

      const result = suggestGoal(elderlyProfile, "MAINTAIN");
      expect(result.calories).toBeGreaterThan(0);
      expect(result.protein).toBeGreaterThan(0);
    });

    it("should suggest higher calories for GAIN than MAINTAIN", () => {
      const maintain = suggestGoal(validProfile, "MAINTAIN");
      const gain = suggestGoal(validProfile, "GAIN");

      expect(gain.calories).toBeGreaterThan(maintain.calories);
    });

    it("should suggest lower calories for LOSE than MAINTAIN", () => {
      const maintain = suggestGoal(validProfile, "MAINTAIN");
      const lose = suggestGoal(validProfile, "LOSE");

      expect(lose.calories).toBeLessThan(maintain.calories);
    });

    it("should suggest macros > 0 for valid profile", () => {
      const result = suggestGoal(validProfile, "MAINTAIN");

      expect(result.protein).toBeGreaterThan(0);
      expect(result.carbs).toBeGreaterThan(0);
      expect(result.fat).toBeGreaterThan(0);
    });

    it("should handle profile with minimal weight (20 kg child)", () => {
      const lightProfile = {
        gender: "MALE",
        birthDate: new Date(new Date().getFullYear() - 8, 0, 15),
        heightCm: 120,
        weightKg: 20,
        activityLevel: "MODERATE",
      };

      const result = suggestGoal(lightProfile, "MAINTAIN");
      expect(result.calories).toBeGreaterThan(0);
    });

    it("should handle profile with high weight (120 kg adult)", () => {
      const heavyProfile = {
        gender: "MALE",
        birthDate: new Date("1980-01-15"),
        heightCm: 185,
        weightKg: 120,
        activityLevel: "LIGHT",
      };

      const result = suggestGoal(heavyProfile, "MAINTAIN");
      expect(result.calories).toBeGreaterThan(2000);
    });

    it("should handle all activity levels in suggestGoal", () => {
      const activities = ["LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"];
      const results: SuggestedGoal[] = [];

      for (const activity of activities) {
        const profile = { ...validProfile, activityLevel: activity };
        const result = suggestGoal(profile, "MAINTAIN");
        results.push(result);
      }

      // Each activity level should produce a result
      expect(results).toHaveLength(4);
      expect(results[0].calories).toBeLessThan(results[1].calories); // LIGHT < MODERATE
      expect(results[1].calories).toBeLessThan(results[2].calories); // MODERATE < ACTIVE
      expect(results[2].calories).toBeLessThan(results[3].calories); // ACTIVE < VERY_ACTIVE
    });

    it("should handle both gender paths (MALE vs FEMALE)", () => {
      const maleProfile = { ...validProfile, gender: "MALE" };
      const femaleProfile = { ...validProfile, gender: "FEMALE" };

      const maleResult = suggestGoal(maleProfile, "MAINTAIN");
      const femaleResult = suggestGoal(femaleProfile, "MAINTAIN");

      // Female typically has lower BMR, so lower TDEE
      expect(maleResult.calories).toBeGreaterThan(femaleResult.calories);
    });

    it("should handle UNSPECIFIED gender in suggestGoal", () => {
      const unspecifiedProfile = { ...validProfile, gender: "UNSPECIFIED" };
      expect(() => suggestGoal(unspecifiedProfile, "MAINTAIN")).toThrow();
    });
  });
});
