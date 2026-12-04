// lib/utils/csv.ts

/**
 * Utility CSV minimal (RFC 4180) untuk fitur import/export admin —
 * PRD Section 11 & 16. Sengaja tidak pakai library eksternal:
 * kebutuhannya cuma parse & serialize tabel sederhana.
 */

/**
 * Parse teks CSV jadi array of rows. Mendukung:
 * - field ber-quote (`"a, b"`)
 * - escaped quote di dalam quote (`""` → `"`)
 * - newline di dalam field ber-quote
 * - line ending CRLF maupun LF
 * Baris kosong murni di-skip.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    // Skip baris kosong murni (mis. trailing newline di akhir file).
    if (!(row.length === 1 && row[0] === "")) rows.push(row);
    row = [];
  };

  while (i < text.length) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"'; // escaped quote
          i += 2;
        } else {
          inQuotes = false;
          i += 1;
        }
      } else {
        field += char;
        i += 1;
      }
      continue;
    }

    if (char === '"' && field === "") {
      inQuotes = true;
      i += 1;
    } else if (char === ",") {
      pushField();
      i += 1;
    } else if (char === "\r" && text[i + 1] === "\n") {
      pushRow();
      i += 2;
    } else if (char === "\n" || char === "\r") {
      pushRow();
      i += 1;
    } else {
      field += char;
      i += 1;
    }
  }
  // Field/baris terakhir (file tanpa trailing newline).
  if (field !== "" || row.length > 0) pushRow();

  return rows;
}

/**
 * Parse CSV yang punya header row jadi array of record.
 * Header di-trim & di-lowercase-kan supaya toleran terhadap
 * "Name" vs "name" vs " name ". Kolom lebih di suatu baris diabaikan;
 * kolom kurang jadi string kosong.
 */
export function parseCsvWithHeader(text: string): {
  header: string[];
  records: Record<string, string>[];
} {
  const rows = parseCsv(text);
  if (rows.length === 0) return { header: [], records: [] };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const records = rows.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    header.forEach((key, idx) => {
      record[key] = cells[idx] ?? "";
    });
    return record;
  });

  return { header, records };
}

/** Quote field kalau mengandung koma/quote/newline (RFC 4180). */
function escapeCsvField(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serialize header + rows jadi teks CSV (CRLF, sesuai RFC 4180). */
export function toCsv(header: string[], rows: unknown[][]): string {
  const lines = [header, ...rows].map((cells) => cells.map(escapeCsvField).join(","));
  return lines.join("\r\n") + "\r\n";
}
