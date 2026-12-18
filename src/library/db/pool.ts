import "server-only";
import pg from "pg";
import { readViewAs } from "@/library/auth/viewAs";

export type Db = pg.PoolClient;

// Timestamps leave the database as ISO strings, matching the types the app declares, and can be
// passed to client components and server action results without being Date objects.
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (value) => new Date(value).toISOString());

/**
 * One pool per server process. Kept on `globalThis` so dev hot reloads do not open new ones,
 * and rebuilt if DATABASE_URL changes (e.g. after editing `.env` in dev).
 */
function getPool(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set.");

  const store = globalThis as typeof globalThis & { naijabizDb?: { url: string; pool: pg.Pool } };
  if (store.naijabizDb?.url !== connectionString) {
    void store.naijabizDb?.pool.end().catch(() => undefined);
    // Small on purpose: every serverless instance gets its own pool. Use Neon's pooled
    // connection string (the host with `-pooler`) so many instances share few connections.
    store.naijabizDb = {
      url: connectionString,
      pool: new pg.Pool({ connectionString, max: 5, idleTimeoutMillis: 120_000 }),
    };
  }
  return store.naijabizDb.pool;
}

// Network hiccups while opening a connection: the host name did not resolve this time, or the
// connection was refused or dropped. Nothing has run yet, so trying again is always safe.
const RETRYABLE = new Set(["ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED"]);
const RETRY_DELAYS_MS = [200, 500, 1200];

/** Takes a connection from the pool, retrying a few times when the network briefly fails. */
async function connect(): Promise<pg.PoolClient> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getPool().connect();
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (attempt >= RETRY_DELAYS_MS.length || !code || !RETRYABLE.has(code)) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
}

/** Runs one query outside any user context. For public reference data only (e.g. plans). */
export async function queryPublic<Row extends pg.QueryResultRow>(text: string, values?: unknown[]) {
  const client = await connect();
  try {
    const { rows } = await client.query<Row>(text, values);
    return rows;
  } finally {
    client.release();
  }
}

/**
 * Runs `fn` in one transaction as the signed-in user. Row Level Security applies to every
 * query: the transaction switches to the non-owner `naijabiz_app` role and records the user id
 * that the RLS policies read through `app.current_user_id()`.
 */
export async function withUser<T>(userId: string, fn: (db: Db) => Promise<T>): Promise<T> {
  // A super admin's "view as" gets a read-only transaction, so the database refuses any write.
  const viewing = (await readViewAs())?.targetId === userId;
  const client = await connect();
  try {
    await client.query(viewing ? "begin read only" : "begin");
    if (viewing) await client.query("select set_config('app.support_view', 'on', true)");
    await client.query("set local role naijabiz_app");
    await client.query("select set_config('app.user_id', $1, true)", [userId]);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
