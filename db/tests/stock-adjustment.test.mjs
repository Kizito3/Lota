// DB-level tests for the `app.adjust_stock` PostgreSQL function. See db/tests/README.md.
//
// Recounting, receiving outside a PO, or writing off damage all go through adjust_stock, which
// changes the count and writes a ledger row together. p_mode is 'add', 'remove', or 'set'.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { client, resetAndMigrate, asUser, seedBusiness } from "./helpers.mjs";

before(async () => {
  await client.connect();
  await resetAndMigrate();
});
after(() => client.end());

let ctx;
beforeEach(async () => {
  await client.query("rollback").catch(() => {});
  await client.query("begin");

  const { userId, businessId, branchId } = await seedBusiness("adj");
  const {
    rows: [prod],
  } = await client.query(
    `insert into products(business_id, name, selling_price, cost_price, track_stock)
     values ($1, 'Rice', 1000, 600, true) returning id`,
    [businessId],
  );
  await client.query(
    `insert into branch_stock(business_id, branch_id, product_id, quantity) values ($1, $2, $3, 10)`,
    [businessId, branchId, prod.id],
  );

  ctx = { userId, businessId, branchId, productId: prod.id };
});

// branch is null so the function uses the main branch, like the real action.
const ADJUST = `select app.adjust_stock($1, $2, null, $3, $4, $5) as qty`;

function adjust(mode, quantity, userId = ctx.userId) {
  return asUser(userId, ADJUST, [ctx.businessId, ctx.productId, mode, quantity, "stock count"]);
}

async function stockQty() {
  const {
    rows: [row],
  } = await client.query(`select quantity from branch_stock where product_id = $1`, [
    ctx.productId,
  ]);
  return Number(row.quantity);
}

test("'add' increases the count and logs an adjustment_in", async () => {
  const res = await adjust("add", 5); // 10 → 15
  assert.equal(Number(res.rows[0].qty), 15, "the function returns the new count");
  assert.equal(await stockQty(), 15);

  const {
    rows: [mv],
  } = await client.query(
    `select quantity_change, balance_after from inventory_movements where product_id = $1 and type = 'adjustment_in'`,
    [ctx.productId],
  );
  assert.equal(Number(mv.quantity_change), 5);
  assert.equal(Number(mv.balance_after), 15);
});

test("'remove' decreases the count and logs an adjustment_out", async () => {
  const res = await adjust("remove", 4); // 10 → 6
  assert.equal(Number(res.rows[0].qty), 6);
  assert.equal(await stockQty(), 6);

  const {
    rows: [mv],
  } = await client.query(
    `select quantity_change from inventory_movements where product_id = $1 and type = 'adjustment_out'`,
    [ctx.productId],
  );
  assert.equal(Number(mv.quantity_change), -4);
});

test("'set' makes the count exactly the given number", async () => {
  const res = await adjust("set", 7); // 10 → 7
  assert.equal(Number(res.rows[0].qty), 7);
  assert.equal(await stockQty(), 7);
});

test("cannot remove more than is in stock", async () => {
  await assert.rejects(adjust("remove", 20), /cannot remove/i);
});

test("a cashier cannot adjust stock (only owner / manager / inventory manager)", async () => {
  const cashierId = randomUUID();
  await client.query(
    `insert into neon_auth."user"(id, email, name) values ($1, 'cashier@test.co', 'Cashier')`,
    [cashierId],
  );
  await client.query(
    `insert into profiles(id, full_name, email) values ($1, 'Cashier', 'cashier@test.co')`,
    [cashierId],
  );
  await client.query(
    `insert into business_members(business_id, user_id, role, status) values ($1, $2, 'cashier', 'active')`,
    [ctx.businessId, cashierId],
  );

  await assert.rejects(adjust("add", 5, cashierId), /permission/i);
});
