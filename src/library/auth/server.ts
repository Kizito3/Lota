import { createNeonAuth } from "@neon/auth/next/server";

/** Neon Auth on the server: route handler, proxy middleware, session and JWT access. */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL ?? "",
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET ?? "",
  },
});
