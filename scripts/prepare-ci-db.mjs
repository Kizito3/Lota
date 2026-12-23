// Creates the neon_auth."user" table that Neon Auth owns in production (so it is deliberately not
// in our migrations). A throwaway CI database doesn't have it, so `npm run migrate` would fail
// without this. CI/throwaway use only — against a real database it is a harmless no-op.
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query("create schema if not exists neon_auth");
  await client.query(
    `create table if not exists neon_auth."user" (
       id uuid primary key default gen_random_uuid(),
       email text,
       name text
     )`,
  );
  console.info("neon_auth stub ready");
} finally {
  await client.end();
}
