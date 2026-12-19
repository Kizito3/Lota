/**
 * Two figure cards share a phone's width, so a longer amount gets smaller text to stay on one
 * line. Add the card's own `sm:` size after this for larger screens.
 */
export function phoneFigureSize(value: string): string {
  if (value.length <= 10) return "text-lg";
  if (value.length <= 12) return "text-base";
  if (value.length <= 14) return "text-[13px]";
  return "text-xs";
}
