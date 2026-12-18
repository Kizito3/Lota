import "server-only";
import { cache } from "react";
import { z } from "zod";
import { requireAdmin } from "@/library/auth/admin";
import { withUser } from "@/library/db/pool";

export const ADMIN_USERS_PAGE_SIZE = 25;

/** Runs one of the `app.admin_*` functions, which check again that the caller is a super admin. */
async function adminQuery<T>(sql: string, values: unknown[] = []): Promise<T> {
  const user = await requireAdmin();
  return withUser(user.id, async (db) => {
    const { rows } = await db.query<{ result: T }>(`select ${sql} as result`, values);
    return rows[0]!.result;
  });
}

export async function getAdminUsers({ search = "", page = 1 }: GetAdminUsersParams = {}): Promise<AdminUserPage> {
  const current = Number.isInteger(page) && page > 0 ? page : 1;
  const { users, total } = await adminQuery<{ users: AdminUserSummary[]; total: number }>("app.admin_users($1, $2, $3)", [
    search.slice(0, 120),
    ADMIN_USERS_PAGE_SIZE,
    (current - 1) * ADMIN_USERS_PAGE_SIZE,
  ]);
  return { users, total, page: current, pageCount: Math.max(1, Math.ceil(total / ADMIN_USERS_PAGE_SIZE)) };
}

/** One account with its businesses and admin history, or null when the id matches nothing. */
export const getAdminUser = cache(async (userId: string): Promise<AdminUserDetail | null> => {
  if (!z.uuid().safeParse(userId).success) return null;
  return adminQuery<AdminUserDetail | null>("app.admin_user($1)", [userId]);
});

/** Everyone who agreed to marketing email, suspended accounts left out. */
export async function getMarketingList() {
  return adminQuery<MarketingContact[]>("app.admin_marketing_list()");
}
