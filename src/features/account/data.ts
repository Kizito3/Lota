import "server-only";
import type { Db } from "@/library/db/pool";
import type { SessionUser } from "@/library/auth/session";

/** Shared SQL for the signed-in user's account, used by `api.ts` and the business actions. */

/** The profile mirrors the Neon Auth user. Creates it on first sign-in and keeps the email in step. */
export async function ensureProfile(db: Db, user: SessionUser) {
  await db.query(
    `insert into profiles (id, full_name, email) values ($1, $2, $3)
     on conflict (id) do update set email = excluded.email where profiles.email <> excluded.email`,
    [user.id, user.name, user.email],
  );
}

export async function loadAccount(db: Db, userId: string): Promise<Account> {
  const profile = await db.query<AccountProfile>(
    `select id, full_name as "fullName", email, phone, avatar_url as "avatarUrl",
            marketing_opt_in_at is not null as "marketingOptIn"
     from profiles where id = $1`,
    [userId],
  );
  const businesses = await db.query<AccountBusiness>(
    `select b.id, b.name, b.slug, b.logo_url as "logoUrl", m.role,
            b.onboarding_completed_at is not null as "onboardingCompleted"
     from business_members m
     join businesses b on b.id = m.business_id
     where m.user_id = $1 and m.status = 'active'
     order by m.joined_at`,
    [userId],
  );

  const row = profile.rows[0];
  if (!row) throw new Error("Profile missing after sign-in sync.");
  return { profile: row, businesses: businesses.rows };
}
