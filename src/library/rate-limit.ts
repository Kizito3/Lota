import "server-only";
import { AppError } from "@/library/db/errors";

interface Window {
  count: number;
  resetAt: number;
}

interface Options {
  /** Names the limit, so different actions count separately. */
  name: string;
  /** Who is being limited, usually the user id. */
  key: string;
  limit: number;
  windowMs: number;
}

const MAX_TRACKED = 10_000;

/**
 * Fixed-window rate limit. The counters live in this process's memory, so with several server
 * instances each one counts separately. Move them to a shared store (e.g. Redis) before relying
 * on this as protection against abuse.
 */
export function checkRateLimit({ name, key, limit, windowMs }: Options) {
  const store = globalThis as typeof globalThis & { naijabizRateLimits?: Map<string, Window> };
  const windows = (store.naijabizRateLimits ??= new Map());
  const now = Date.now();
  const id = `${name}:${key}`;

  const current = windows.get(id);
  if (!current || current.resetAt <= now) {
    windows.set(id, { count: 1, resetAt: now + windowMs });
  } else {
    current.count += 1;
    if (current.count > limit) {
      throw new AppError("Too many attempts. Please wait a moment and try again.");
    }
  }

  if (windows.size > MAX_TRACKED) {
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
  }
}
