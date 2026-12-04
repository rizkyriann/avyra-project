import { describe, expect, it } from "vitest";

import { parseCsvWithHeader, toCsv } from "@/lib/utils/csv";

describe("CSV utilities", () => {
  it("escapes commas, quotes, and line breaks for downloadable reports", () => {
    const csv = toCsv(
      ["row", "field", "issue"],
      [[2, "name", 'Contains a comma, quote " and\nline']],
    );

    expect(csv).toContain('2,name,"Contains a comma, quote "" and\nline"');
    expect(parseCsvWithHeader(csv).records).toEqual([
      { row: "2", field: "name", issue: 'Contains a comma, quote " and\nline' },
    ]);
  });

  it("normalizes headers while preserving one record per CSV row", () => {
    expect(parseCsvWithHeader(" Row , Field , Issue\r\n1,name,Required\r\n")).toEqual({
      header: ["row", "field", "issue"],
      records: [{ row: "1", field: "name", issue: "Required" }],
    });
  });
});
