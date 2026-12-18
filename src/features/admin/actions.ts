"use server";

import { z } from "zod";
import { runAction } from "@/library/actions";
import { requireAdmin } from "@/library/auth/admin";
import { startViewAs, stopViewAs } from "@/library/auth/viewAs";
import { AppError } from "@/library/db/errors";
import { withUser, type Db } from "@/library/db/pool";

async function asAdmin<T>(fn: (db: Db, adminId: string) => Promise<T>) {
  const admin = await requireAdmin();
  return withUser(admin.id, (db) => fn(db, admin.id));
}

const userIdSchema = z.uuid();
const reasonSchema = z.string().trim().min(3, "Say why, in a few words.").max(500, "Keep it under 500 characters.");

export async function suspendUserAction({ userId, reason }: SuspendUserParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const id = userIdSchema.parse(userId);
    const why = reasonSchema.parse(reason);
    await asAdmin((db) => db.query(`select app.admin_suspend($1, $2)`, [id, why]));
    return { id };
  });
}

export async function unsuspendUserAction(userId: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const id = userIdSchema.parse(userId);
    await asAdmin((db) => db.query(`select app.admin_unsuspend($1)`, [id]));
    return { id };
  });
}

/** Starts a read-only view of someone's account and says where to go. It is logged first. */
export async function startViewAsAction(userId: string): Promise<ActionResult<{ href: string }>> {
  return runAction(async () => {
    const id = userIdSchema.parse(userId);
    const { adminId, slug } = await asAdmin(async (db, admin) => {
      const { rows } = await db.query<{ user: AdminUserDetail | null }>(`select app.admin_user($1) as "user"`, [id]);
      const business = rows[0]?.user?.businesses.find((item) => item.onboardingCompleted);
      if (!business) throw new AppError("This person has not set up a business yet.");
      await db.query(`select app.admin_log_view($1)`, [id]);
      return { adminId: admin, slug: business.slug };
    });

    await startViewAs({ adminId, targetId: id });
    return { href: `/app/${slug}/dashboard` };
  });
}

/** Not wrapped in `runAction`, which refuses everything while viewing. It only drops a cookie. */
export async function stopViewAsAction(): Promise<void> {
  await stopViewAs();
}
