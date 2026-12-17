/**
 * A same-site path to send someone to after they sign in, taken from a `?next=` value.
 * Only plain paths such as "/join/abc" are allowed, so a link cannot send people to another site.
 */
export function safeNextPath(value: string | undefined): string | undefined {
  if (!value || !/^\/[A-Za-z0-9/_-]*$/.test(value) || value.startsWith("//")) return undefined;
  return value;
}
