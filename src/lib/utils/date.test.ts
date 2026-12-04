import { describe, expect, it } from "vitest";

import {
  getAppDateOnly,
  getAppHour,
  isValidDateOnly,
  startOfNextUtcDay,
  startOfUtcDay,
} from "@/lib/utils/date";

describe("date-only helpers", () => {
  it("validates real calendar dates", () => {
    expect(isValidDateOnly("2026-08-08")).toBe(true);
    expect(isValidDateOnly("2026-02-29")).toBe(false);
    expect(isValidDateOnly("08-08-2026")).toBe(false);
  });

  it("creates an inclusive UTC date range boundary", () => {
    expect(startOfUtcDay("2026-08-08").toISOString()).toBe("2026-08-08T00:00:00.000Z");
    expect(startOfNextUtcDay("2026-08-08").toISOString()).toBe("2026-08-09T00:00:00.000Z");
  });

  it("uses Jakarta calendar date and hour", () => {
    const atSixJakarta = new Date("2026-08-08T23:00:00.000Z");
    expect(getAppDateOnly(atSixJakarta)).toBe("2026-08-09");
    expect(getAppHour(atSixJakarta)).toBe(6);
  });
});
