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
