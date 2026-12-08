type QueryValue = string | number | boolean | null | undefined;

/**
 * Turns a params object into `?a=1&b=2`. Skips null, undefined and empty strings.
 * Array values repeat the key (`?tag=a&tag=b`). Returns "" when nothing is left.
 */
export function buildQueryString(params: Record<string, QueryValue | QueryValue[]> = {}): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (item === null || item === undefined || item === "") continue;
      search.append(key, String(item));
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}
