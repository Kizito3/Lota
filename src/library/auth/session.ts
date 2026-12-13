import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { auth } from "@/library/auth/server";
import { AppError } from "@/library/db/errors";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** The signed-in user from the Neon Auth session cookie, or null. Looked up once per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // The session lives in cookies, so this is never static. Say so here, outside the auth SDK.
  await connection();
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user?.id || !user.email) return null;

  return {
    id: user.id,
    email: user.email.toLowerCase(),
    name: user.name?.trim() || user.email,
  };
});

/** Like `getSessionUser`, but stops the request when nobody is signed in. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError("Please sign in to continue.");
  return user;
}
