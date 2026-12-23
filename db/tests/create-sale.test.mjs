// DB-level tests for the `app.create_sale` PostgreSQL function.
//
// These run the real migrations into a THROWAWAY PostgreSQL database and call the SQL function
// exactly the way the app does (src/library/db/pool.ts: switch to the naijabiz_app role and set
// app.user_id), then check the outcomes. They catch logic bugs AND schema drift (e.g. a renamed
// column that breaks the function) before a user ever hits it.
//
// Runner: Node's built-in test runner (`node --test`) — no extra dependency. Uses `pg`.
//
// How to run: see db/tests/README.md. In short, point TEST_DATABASE_URL at a disposable database
// (a Docker container or a Neon branch — NEVER your real database) and run `npm run test:db`.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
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

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const client = new pg.Client({ connectionString: url });

/** Runs one statement as the signed-in app user, exactly like src/library/db/pool.ts does. */
async function asUser(userId, sql, params) {
  await client.query("set local role naijabiz_app");
  await client.query("select set_config('app.user_id', $1, true)", [userId]);
  const res = await client.query(sql, params);
  await client.query("reset role"); // back to the owner role so assertions can read every row
  return res;
}

before(async () => {
  await client.connect();

  // Start from a clean slate so the test can be re-run against the same database.
  await client.query(`drop schema if exists app cascade`);
  await client.query(`drop schema if exists neon_auth cascade`);
  await client.query(`drop schema public cascade`);
  await client.query(`create schema public`);

  // neon_auth."user" is owned and populated by Neon Auth in production, so it is NOT in our
  // migrations. A throwaway DB doesn't have it — stub the columns our schema/functions reference.
  await client.query(`create schema neon_auth`);
  await client.query(
    `create table neon_auth."user" (id uuid primary key default gen_random_uuid(), email text, name text)`,
  );

  // Apply every migration in order, the same way scripts/migrate.mjs does.
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    try {
      await client.query(await readFile(path.join(migrationsDir, file), "utf8"));
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
  }
});

after(async () => {
  await client.end();
});

// Each test gets fresh data inside a transaction that is rolled back afterwards, so tests never
// affect each other and nothing is left behind.
let ctx;
beforeEach(async () => {
  await client.query("rollback").catch(() => {}); // clear any transaction left by the prior test
  await client.query("begin");

  const userId = randomUUID();
  const slug = `t-${randomUUID().slice(0, 8)}`;

  await client.query(
    `insert into neon_auth."user"(id, email, name) values ($1, 'owner@test.co', 'Owner')`,
    [userId],
  );
  await client.query(
    `insert into profiles(id, full_name, email) values ($1, 'Owner', 'owner@test.co')`,
    [userId],
  );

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
  // A business is read-only (block_writes_when_locked trigger) and credit sales are gated unless
  // it has a live subscription, so give it a Business-plan trial before inserting any locked rows.
  await client.query(
    `insert into subscriptions(business_id, plan_code, status, trial_ends_at)
     values ($1, 'business', 'trialing', now() + interval '30 days')`,
    [biz.id],
  );
  const {
    rows: [prod],
  } = await client.query(
    `insert into products(business_id, name, selling_price, cost_price, track_stock)
     values ($1, 'Rice', 1000, 600, true) returning id`,
    [biz.id],
  );
  await client.query(
    `insert into branch_stock(business_id, branch_id, product_id, quantity) values ($1, $2, $3, 10)`,
    [biz.id, branch.id, prod.id],
  );
  // next_document_number() UPDATEs this row and raises NB404 if it is missing, so seed it.
  await client.query(
    `insert into document_sequences(business_id, doc_type, prefix, next_value) values ($1, 'sale', 'S', 1)`,
    [biz.id],
  );
  const {
    rows: [cust],
  } = await client.query(
    `insert into customers(business_id, name) values ($1, 'Walk-in') returning id`,
    [biz.id],
  );

  ctx = { userId, businessId: biz.id, productId: prod.id, customerId: cust.id };
});

const items = (quantity) => JSON.stringify([{ product_id: ctx.productId, quantity }]);
const cashPayment = (amount) => JSON.stringify([{ method: "cash", amount }]);

// branch is passed as null so the function picks the main branch, exactly like the real action.
const CREATE_SALE = `select app.create_sale($1, null, $2, $3::jsonb, $4::jsonb, $5, $6)`;

test("sells stock, records the payment, and moves the stock ledger", async () => {
  await asUser(ctx.userId, CREATE_SALE, [
    ctx.businessId,
    null,
    items(3),
    cashPayment(3000),
    null,
    null,
  ]);

  const {
    rows: [stock],
  } = await client.query(`select quantity from branch_stock where product_id = $1`, [
    ctx.productId,
  ]);
  assert.equal(Number(stock.quantity), 7, "stock should fall from 10 to 7");

  const {
    rows: [sale],
  } = await client.query(`select total, payment_status from sales where business_id = $1`, [
    ctx.businessId,
  ]);
  assert.equal(Number(sale.total), 3000);
  assert.equal(sale.payment_status, "paid");

  const {
    rows: [paid],
  } = await client.query(
    `select coalesce(sum(amount), 0) as total from sale_payments where business_id = $1`,
    [ctx.businessId],
  );
  assert.equal(Number(paid.total), 3000, "a payment of 3000 should be recorded");

  const {
    rows: [mv],
  } = await client.query(
    `select type, quantity_change, balance_after from inventory_movements where product_id = $1`,
    [ctx.productId],
  );
  assert.equal(mv.type, "sale");
  assert.equal(Number(mv.quantity_change), -3);
  assert.equal(Number(mv.balance_after), 7);
});

test("refuses to oversell a stock-tracked product", async () => {
  await assert.rejects(
    asUser(ctx.userId, CREATE_SALE, [
      ctx.businessId,
      null,
      items(20),
      cashPayment(20000),
      null,
      null,
    ]),
    /in stock/i,
    "selling 20 when only 10 are in stock should fail",
  );
});

test("refuses a credit sale with no customer", async () => {
  await assert.rejects(
    // pays 1000 of a 3000 sale, but passes no customer to carry the 2000 debt
    asUser(ctx.userId, CREATE_SALE, [
      ctx.businessId,
      null,
      items(3),
      cashPayment(1000),
      null,
      null,
    ]),
    /customer/i,
  );
});

test("raises the customer's debt on a credit sale", async () => {
  // pays 1000 of a 3000 sale, with a customer to owe the remaining 2000
  await asUser(ctx.userId, CREATE_SALE, [
    ctx.businessId,
    ctx.customerId,
    items(3),
    cashPayment(1000),
    null,
    null,
  ]);

  const {
    rows: [cust],
  } = await client.query(`select outstanding_balance from customers where id = $1`, [
    ctx.customerId,
  ]);
  assert.equal(Number(cust.outstanding_balance), 2000, "the customer should owe the unpaid 2000");

  const {
    rows: [sale],
  } = await client.query(`select payment_status from sales where business_id = $1`, [
    ctx.businessId,
  ]);
  assert.equal(sale.payment_status, "partially_paid");
});
