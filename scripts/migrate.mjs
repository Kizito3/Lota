// Applies db/migrations/*.sql in name order, each in its own transaction, once.
// Run with `npm run migrate`. DATABASE_URL must be the database owner's connection,
// because the migrations create roles, policies and functions.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // Missing file: fall back to the process environment.
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set");

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");
const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();

try {
  await client.query(`create schema if not exists app`);
  await client.query(
    `create table if not exists app.schema_migrations (
       name text primary key,
       applied_at timestamptz not null default now()
     )`,
  );
  const applied = new Set(
    (await client.query("select name from app.schema_migrations")).rows.map((row) => row.name),
  );

  const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into app.schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.info(`applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      console.error(`failed ${file}`);
      throw error;
    }
  }
  console.info("migrations up to date");
} finally {
  await client.end();
}
