import "server-only";
import { cache } from "react";
import { getSessionUser, requireUser, type SessionUser } from "@/library/auth/session";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";

/**
 * Whether the signed-in user is a super admin: someone listed in `platform_admins`
 * (add one with `npm run make-admin`). Asked of the database once per request.
 */
export const isPlatformAdmin = cache(async (): Promise<boolean> => {
  const user = await getSessionUser();
  if (!user) return false;

  return withUser(user.id, async (db) => {
    const { rows } = await db.query<{ isAdmin: boolean }>(`select app.is_platform_admin() as "isAdmin"`);
    return rows[0]?.isAdmin === true;
  });
});

/** Stops the request unless a super admin is signed in. Returns that user. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await isPlatformAdmin())) throw new AppError("You do not have access to this.");
  return user;
}
