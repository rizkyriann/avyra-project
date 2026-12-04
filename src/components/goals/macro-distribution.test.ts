import { describe, expect, it } from "vitest";
import {
  distributionToGrams,
  gramsToDistribution,
  normalizeDistribution,
  updateDistribution,
} from "./macro-distribution";

describe("macro distribution", () => {
  it("normalizes the legacy 30/40/30 suggestion to a valid AMDR split", () => {
    expect(normalizeDistribution({ protein: 30, carbs: 40, fat: 30 })).toEqual({
      protein: 30,
      carbs: 45,
      fat: 25,
    });
  });

  it("redistributes the untouched macros when a slider changes", () => {
    expect(updateDistribution({ protein: 30, carbs: 45, fat: 25 }, "protein", 35)).toEqual({
      protein: 35,
      carbs: 45,
      fat: 20,
    });
  });

  it("keeps macro percentages within AMDR limits and totals 100%", () => {
    const result = updateDistribution({ protein: 30, carbs: 45, fat: 25 }, "carbs", 65);

    expect(result).toEqual({ protein: 15, carbs: 65, fat: 20 });
    expect(result.protein + result.carbs + result.fat).toBe(100);
  });

  it("converts a fixed calorie target into macro grams", () => {
    expect(distributionToGrams(2000, { protein: 30, carbs: 45, fat: 25 })).toEqual({
      protein: 150,
      carbs: 225,
      fat: 56,
    });
  });

  it("normalizes legacy grams back into the AMDR range", () => {
    expect(gramsToDistribution(2000, { protein: 150, carbs: 200, fat: 67 })).toEqual({
      protein: 30,
      carbs: 45,
      fat: 25,
    });
  });
});
