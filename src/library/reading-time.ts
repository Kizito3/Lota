/** About 200 words a minute, never less than a minute. The blog queries use the same rule. */
export function readingMinutes(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
