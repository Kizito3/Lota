import { cache } from "react";
import { cookies } from "next/headers";
import { auth } from "@/library/auth/server";

type TokenResult = { data?: { token?: unknown } | null };

// `auth.token()` is a proxied call to Neon Auth's GET /token (JWT plugin). The SDK types
// endpoints outside its client typings as `unknown`, so check the shape before using it.
async function fetchJwt(): Promise<string | null> {
  const tokenEndpoint = auth.token;
  if (typeof tokenEndpoint !== "function") return null;
  const result = (await tokenEndpoint()) as TokenResult;
  const token = result?.data?.token;
  return typeof token === "string" && token.length > 0 ? token : null;
}

/**
 * Authorization header for HTTP_SERVER: a short-lived Neon Auth JWT for the signed-in user.
 * Visitors without a Neon Auth session cookie get no header and no call to Neon Auth.
 * Cached per request so one page render asks Neon Auth for a token once.
 */
const getAuthHeaders = cache(async (): Promise<HeadersInit> => {
  const cookieStore = await cookies();
  const hasSession = cookieStore
    .getAll()
    .some((cookie) => cookie.name.endsWith("neon-auth.session_token"));
  if (!hasSession) return {};

  const token = await fetchJwt();

  if (!token) return {};

  return {
    Authorization: `Bearer ${token}`,
  };
});

export { getAuthHeaders };
