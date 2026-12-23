# Database tests

These tests run the real migrations into a **throwaway PostgreSQL database** and call the SQL
functions (e.g. `app.create_sale`) the same way the app does, then check the results. They catch
logic bugs and schema drift (like a renamed column) **before a user hits them**.

> ⚠️ Never point these tests at your real database. They create and reset schemas. Use a disposable
> database only — a local Docker container or a Neon branch.

## Option A — Docker (self-contained, nothing touches Neon)

Requires **Docker Desktop running**.

```powershell
# 1. Start a throwaway Postgres (port 5433 so it can't clash with a local 5432)
docker run -d --name lota-test -e POSTGRES_PASSWORD=test -p 5433:5432 postgres:16

# 2. Point the tests at it and run them
$env:TEST_DATABASE_URL = "postgres://postgres:test@localhost:5433/postgres"
npm run test:db

# 3. When finished, throw the database away
docker rm -f lota-test
```

(macOS/Linux: `TEST_DATABASE_URL=postgres://postgres:test@localhost:5433/postgres npm run test:db`)

## Option B — Neon branch (no Docker needed)

Create a **branch** of your Neon database (Neon console → Branches → New branch, or the Neon CLI),
copy its connection string, then:

```powershell
$env:TEST_DATABASE_URL = "postgres://<branch-connection-string>"
npm run test:db
```

Delete the branch afterwards. A branch is an isolated copy, so the tests can reset and reseed it
without affecting your real data.

## What the tests cover

`create-sale.test.mjs` checks the core money/stock guarantees of `app.create_sale`:

- a completed sale decrements stock, records the payment, and writes the stock ledger;
- it refuses to oversell a stock-tracked product;
- it refuses a credit sale with no customer to carry the debt;
- a partial payment raises the customer's outstanding balance.

## Notes

- The tests re-create all schemas on each run, so they are safe to re-run against the same database.
- `neon_auth."user"` is owned by Neon Auth in production and is **not** in our migrations, so the
  test harness stubs it before applying migrations. If you add tables/functions that reference more
  of Neon Auth's columns, extend that stub in `create-sale.test.mjs`.
