import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * The cookie behind a super admin's "view as" mode. It is signed, names the admin it was issued
 * to and expires after an hour. It grants nothing by itself: the session code also checks that
 * the signed-in user is that admin.
 */
const COOKIE = "lota_view_as";
const LIFETIME_SECONDS = 60 * 60;

export interface ViewAs {
  adminId: string;
  targetId: string;
}

function sign(payload: string) {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set.");
  return createHmac("sha256", secret).update(`view-as:${payload}`).digest("base64url");
}

export async function readViewAs(): Promise<ViewAs | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;

  const [adminId, targetId, expires, signature] = value.split(".");
  if (!adminId || !targetId || !expires || !signature) return null;
  const expected = Buffer.from(sign(`${adminId}.${targetId}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (Number(expires) < Date.now()) return null;
  return { adminId, targetId };
}

/** Only callable from a server action. */
export async function startViewAs({ adminId, targetId }: ViewAs) {
  const payload = `${adminId}.${targetId}.${Date.now() + LIFETIME_SECONDS * 1000}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: LIFETIME_SECONDS,
  });
}

export async function stopViewAs() {
  (await cookies()).delete(COOKIE);
}
