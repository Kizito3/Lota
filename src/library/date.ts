const FORMATTER = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "long",
  year: "numeric",
  // Fixed zone so the server and the browser print the same date.
  timeZone: "Africa/Lagos",
});

/** "12 December 2026" in Nigerian time, from an ISO timestamp. */
export function formatDate(iso: string): string {
  return FORMATTER.format(new Date(iso));
}

/** "2026-12-17" plus 14 days is "2026-12-31". Works on calendar dates, so no time zone gets involved. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

/** "12 Dec 2026, 3:45 pm" in Nigerian time, from an ISO timestamp. */
export function formatDateTime(iso: string): string {
  return DATE_TIME_FORMATTER.format(new Date(iso));
}

/** Whole days from now until an ISO timestamp, rounded up, never below zero. */
export function daysUntil(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}
