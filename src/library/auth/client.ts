"use client";

import { createAuthClient } from "@neon/auth/next";

/** Neon Auth in the browser. Talks to this app's /api/auth route, which proxies to Neon. */
export const authClient = createAuthClient();
