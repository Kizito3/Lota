// Shared setup for the DB-level tests. See db/tests/README.md.
// Point TEST_DATABASE_URL at a THROWAWAY database (Docker or a Neon branch); never your real DB.

import { readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error(
    "TEST_DATABASE_URL is not set. Point it at a THROWAWAY database (see db/tests/README.md). " +
      "Never use your real DATABASE_URL.",
  );
}

export const client = new pg.Client({ connectionString: url });

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");

/** Drops everything, stubs the Neon Auth user table, and applies all migrations in order. */
export async function resetAndMigrate() {
  await client.query(`drop schema if exists app cascade`);
  await client.query(`drop schema if exists neon_auth cascade`);
  await client.query(`drop schema public cascade`);
  await client.query(`create schema public`);

  // neon_auth."user" is owned by Neon Auth in production and is NOT in our migrations, so a
  // throwaway DB doesn't have it — stub the columns our schema/functions reference.
  await client.query(`create schema neon_auth`);
  await client.query(
    `create table neon_auth."user" (id uuid primary key default gen_random_uuid(), email text, name text)`,
  );

  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    try {
      await client.query(await readFile(path.join(migrationsDir, file), "utf8"));
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
  }
}

/** Runs a statement as the signed-in app user, exactly like src/library/db/pool.ts does. */
export async function asUser(userId, sql, params) {
  await client.query("set local role naijabiz_app");
  await client.query("select set_config('app.user_id', $1, true)", [userId]);
  const res = await client.query(sql, params);
  await client.query("reset role"); // back to the owner role so later seeding/asserts can read everything
  return res;
}

/**
 * Seeds a user and a business they own, with a main branch and a live Business-plan trial (so the
 * read-only lock and plan gates don't block inserts). Returns the ids. Run inside a transaction.
 */
export async function seedBusiness(label = "shop") {
  const userId = randomUUID();
  const slug = `${label}-${randomUUID().slice(0, 8)}`;
  const email = `${slug}@test.co`;

  await client.query(`insert into neon_auth."user"(id, email, name) values ($1, $2, 'Owner')`, [
    userId,
    email,
  ]);
  await client.query(`insert into profiles(id, full_name, email) values ($1, 'Owner', $2)`, [
    userId,
    email,
  ]);
  const {
    rows: [biz],
  } = await client.query(
    `insert into businesses(name, slug, category, phone, address, created_by)
     values ('Test Shop', $1, 'general_retail', '08000000000', 'Lagos', $2) returning id`,
    [slug, userId],
  );
  await client.query(
    `insert into business_members(business_id, user_id, role, status) values ($1, $2, 'owner', 'active')`,
    [biz.id, userId],
  );
  const {
    rows: [branch],
  } = await client.query(
    `insert into branches(business_id, name, is_main) values ($1, 'Main', true) returning id`,
    [biz.id],
  );
  await client.query(
    `insert into subscriptions(business_id, plan_code, status, trial_ends_at)
     values ($1, 'business', 'trialing', now() + interval '30 days')`,
    [biz.id],
  );
  return { userId, businessId: biz.id, branchId: branch.id };
}
