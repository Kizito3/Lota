# Database tests

These tests run the real migrations into a **throwaway PostgreSQL database** and call the SQL
functions (e.g. `app.create_sale`) the same way the app does, then check the results. They catch
logic bugs and schema drift (like a renamed column) **before a user hits them**.

> ⚠️ Never point these tests at your real database. They create and reset schemas. Use a disposable
> database only — a local Docker container or a Neon branch.

## Set the database URL once (`.env.test`)

`npm run test:db` automatically loads a git-ignored **`.env.test`** file from the project root, so
you set your test database once and never type it again:

```
TEST_DATABASE_URL=postgres://postgres:test@localhost:5433/postgres
```

Each developer keeps their own `.env.test` (it's git-ignored): point it at your Docker container
(Option A) or your Neon branch (Option B). CI sets `TEST_DATABASE_URL` itself and ignores this file.

## Option A — Docker (self-contained, nothing touches Neon)

Requires **Docker Desktop running**.

```powershell
# 1. Start a throwaway Postgres (port 5433 so it can't clash with a local 5432)
docker run -d --name lota-test -e POSTGRES_PASSWORD=test -p 5433:5432 postgres:16

# 2. Put that URL in .env.test (see above), then run the tests
npm run test:db

# 3. When finished, throw the database away
docker rm -f lota-test
```

## Option B — Neon branch (no Docker needed)

Create a **branch** of your Neon database (Neon console → Branches → New branch, or the Neon CLI),
copy its connection string, then:

```powershell
# Put the branch's connection string in .env.test as TEST_DATABASE_URL, then run:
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

`rls.test.mjs` checks tenant isolation (Row-Level Security) — that a user in Business A cannot:

- see Business B's rows (even by id);
- update Business B's rows (RLS hides them);
- insert rows into Business B (RLS `WITH CHECK` rejects them).

`void-sale.test.mjs` checks `app.void_sale`:

- voiding a completed sale restores stock and marks it voided;
- voiding a credit sale reverses the customer's debt;
- an already-voided sale cannot be voided again;
- voiding requires a reason;
- only an owner or manager (not a cashier) may void.

`customer-payment.test.mjs` checks `app.record_customer_payment`:

- paying off a debt clears the balance and settles the sale;
- a partial payment reduces the balance and leaves the sale partially paid;
- you can't pay more than is owed, or pay a customer who owes nothing;
- a payment settles the **oldest** unpaid sale first (FIFO).

`invoice.test.mjs` checks the invoice functions (`create_invoice`, `record_invoice_payment`, `void_invoice`):

- creating an invoice computes subtotal/tax/total and starts unpaid;
- payments update the balance and status (`partially_paid` → `paid`), and can't exceed what's due;
- an unpaid invoice can be voided, but one with a payment on it cannot.

`purchase.test.mjs` checks the purchase-order functions (`create_purchase_order`, `receive_purchase_order`, `cancel_purchase_order`, `record_supplier_payment`):

- receiving an order adds stock, updates the product's cost, and makes the business owe the supplier;
- a partial delivery leaves the order partially received;
- an order with nothing delivered can be cancelled, but a received one cannot;
- paying a supplier reduces what's owed.

`stock-adjustment.test.mjs` checks `app.adjust_stock`:

- `add` / `remove` / `set` change the count correctly and log an adjustment movement;
- you can't remove more than is in stock;
- a cashier can't adjust stock (only owner / manager / inventory manager).

Shared setup (connecting, resetting + migrating, the `asUser` helper, and `seedBusiness`) lives in
`helpers.mjs`. The test files share one database, so `npm run test:db` runs them **serially**
(`--test-concurrency=1`) to avoid them resetting the schema under each other.

## Notes

- The tests re-create all schemas on each run, so they are safe to re-run against the same database.
- `neon_auth."user"` is owned by Neon Auth in production and is **not** in our migrations, so the
  test harness stubs it before applying migrations. If you add tables/functions that reference more
  of Neon Auth's columns, extend that stub in `helpers.mjs` (`resetAndMigrate`).
