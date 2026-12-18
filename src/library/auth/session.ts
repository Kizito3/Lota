import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/library/auth/server";
import { readViewAs } from "@/library/auth/viewAs";
import { AppError } from "@/library/db/errors";
import { queryPublic } from "@/library/db/pool";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  /** Set when a super admin is looking at this account, read-only. */
  viewedBy?: { id: string; email: string };
}

/** Who is really signed in, from the Neon Auth session cookie. Looked up once per request. */
export const getRealUser = cache(async (): Promise<SessionUser | null> => {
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

/**
 * The account the app should show: the signed-in user, or the one a super admin is viewing.
 * Admin pages and checks use `getRealUser` instead.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const user = await getRealUser();
  if (!user) return null;

  const view = await readViewAs();
  if (!view || view.adminId !== user.id) return user;

  const [target] = await queryPublic<{ id: string; name: string; email: string }>(
    `select u.id, u.name, u.email from neon_auth."user" u
     where u.id = $1
       and exists (select 1 from platform_admins where user_id = $2)
       and not exists (select 1 from platform_admins where user_id = $1)`,
    [view.targetId, user.id],
  );
  if (!target) return user;

  return {
    id: target.id,
    email: target.email.toLowerCase(),
    name: target.name?.trim() || target.email,
    viewedBy: { id: user.id, email: user.email },
  };
});

/** The suspension on an account, or null. Looked up once per request. */
export const getSuspension = cache(async (userId: string) => {
  const [row] = await queryPublic<{ reason: string }>(`select reason from account_suspensions where user_id = $1`, [
    userId,
  ]);
  return row ?? null;
});

/**
 * Like `getSessionUser`, but stops the request when nobody is signed in, and sends a suspended
 * account to the page that says so.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError("Please sign in to continue.");
  if (!user.viewedBy && (await getSuspension(user.id))) redirect("/suspended");
  return user;
}
