"use client";

import { createAuthClient } from "@neon/auth/next";

/** Neon Auth in the browser. Talks to this app's /api/auth route, which proxies to Neon. */
export const authClient = createAuthClient();

// Renew the JWT this many milliseconds before it expires (Neon Auth JWTs last 15 minutes).
const EXPIRY_MARGIN_MS = 60_000;

let cachedToken: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string | null> | null = null;

function readExpiry(jwt: string): number {
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as {
      exp?: number;
    };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function fetchToken(): Promise<string | null> {
  // GET /token returns a signed JWT. Do not use getSession().session.token here: when the
  // session is served from the cookie cache it is Neon's opaque session token, not a JWT.
  const { data } = await authClient.token();
  const token = data?.token;
  if (!token) {
    cachedToken = null;
    return null;
  }
  cachedToken = { value: token, expiresAt: readExpiry(token) };
  return token;
}

async function getApiToken(): Promise<string | null> {
  if (cachedToken && cachedToken.expiresAt - EXPIRY_MARGIN_MS > Date.now()) {
    return cachedToken.value;
  }
  pendingToken ??= fetchToken().finally(() => {
    pendingToken = null;
  });
  return pendingToken;
}

/**
 * Authorization header for browser calls to the NaijaBiz API: a short-lived Neon Auth JWT,
 * kept in memory and renewed shortly before it expires.
 * Pass the result as `headers` to HTTP_CLIENT so the token never goes into localStorage.
 */
export async function getBrowserAuthHeaders(): Promise<Record<string, string>> {
  const token = await getApiToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Forget the cached JWT, e.g. after signing out. */
export function clearBrowserAuthToken() {
  cachedToken = null;
}
