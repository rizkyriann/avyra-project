// lib/utils/date.ts
export const APP_TIME_ZONE = "Asia/Jakarta";

/** Return the application's calendar date, independent of the user's device timezone. */
export function getAppDateOnly(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return `${values.year}-${values.month}-${values.day}`;
}

/** Return the latest birth date that represents an age of at least one year. */
export function getLatestValidBirthDate(date = new Date()): string {
  const latestBirthDate = new Date(`${getAppDateOnly(date)}T00:00:00.000Z`);
  latestBirthDate.setUTCFullYear(latestBirthDate.getUTCFullYear() - 1);
  return latestBirthDate.toISOString().slice(0, 10);
}

/** Return the application's current hour for meal-type suggestions. */
export function getAppHour(date = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    hour: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;

  return hour ? Number(hour) : 0;
}

/**
 * Normalisasi Date ke tengah malam UTC (strip komponen waktu) —
 * dipakai setiap kali menulis/membaca MealLog.date, supaya
 * perbandingan & unique constraint [profileId, date, mealType]
 * konsisten terlepas dari jam berapa request dikirim.
 */
export function toUTCDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Validate the calendar date format used by date-only API filters. */
export function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function startOfUtcDay(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function startOfNextUtcDay(value: string): Date {
  const nextDay = startOfUtcDay(value);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay;
}
