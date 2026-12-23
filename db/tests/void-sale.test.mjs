// DB-level tests for the `app.void_sale` PostgreSQL function. See db/tests/README.md.
//
// Voiding a sale must undo everything the sale did: put the stock back, reverse the customer's
// debt, and mark the sale cancelled — all atomically. These tests lock that in.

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

  const { userId, businessId, branchId } = await seedBusiness("void");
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
  await client.query(
    `insert into document_sequences(business_id, doc_type, prefix, next_value) values ($1, 'sale', 'S', 1)`,
    [businessId],
  );
  const {
    rows: [cust],
  } = await client.query(
    `insert into customers(business_id, name) values ($1, 'Walk-in') returning id`,
    [businessId],
  );

  ctx = { userId, businessId, branchId, productId: prod.id, customerId: cust.id };
});

const items = (quantity) => JSON.stringify([{ product_id: ctx.productId, quantity }]);
const cashPayment = (amount) => JSON.stringify([{ method: "cash", amount }]);
const CREATE_SALE = `select app.create_sale($1, null, $2, $3::jsonb, $4::jsonb, $5, $6) as id`;
const VOID_SALE = `select app.void_sale($1, $2, $3)`;

/** Records a sale and returns its id. Defaults to a 3 × 1000 = 3000 sale paid in full. */
async function createSale({ customer = null, quantity = 3, paid = 3000 } = {}) {
  const res = await asUser(ctx.userId, CREATE_SALE, [
    ctx.businessId,
    customer,
    items(quantity),
    cashPayment(paid),
    null,
    null,
  ]);
  return res.rows[0].id;
}

test("voiding a completed sale restores stock and marks it voided", async () => {
  const saleId = await createSale({ quantity: 3, paid: 3000 }); // stock 10 → 7
  await asUser(ctx.userId, VOID_SALE, [ctx.businessId, saleId, "customer returned the goods"]);

  const {
    rows: [stock],
  } = await client.query(`select quantity from branch_stock where product_id = $1`, [
    ctx.productId,
  ]);
  assert.equal(Number(stock.quantity), 10, "stock should return to 10");

  const {
    rows: [sale],
  } = await client.query(`select status, void_reason from sales where id = $1`, [saleId]);
  assert.equal(sale.status, "voided");
  assert.equal(sale.void_reason, "customer returned the goods");

  const {
    rows: [reversal],
  } = await client.query(
    `select quantity_change, balance_after from inventory_movements
     where product_id = $1 and type = 'sale_reversal'`,
    [ctx.productId],
  );
  assert.equal(Number(reversal.quantity_change), 3, "the reversal puts the 3 units back");
  assert.equal(Number(reversal.balance_after), 10);
});

test("voiding a credit sale reverses the customer's debt", async () => {
  const saleId = await createSale({ customer: ctx.customerId, quantity: 3, paid: 1000 }); // owes 2000

  const {
    rows: [before],
  } = await client.query(`select outstanding_balance from customers where id = $1`, [
    ctx.customerId,
  ]);
  assert.equal(Number(before.outstanding_balance), 2000, "debt is 2000 before the void");

  await asUser(ctx.userId, VOID_SALE, [ctx.businessId, saleId, "wrong order"]);

  const {
    rows: [after],
  } = await client.query(`select outstanding_balance, total_spent from customers where id = $1`, [
    ctx.customerId,
  ]);
  assert.equal(Number(after.outstanding_balance), 0, "the 2000 debt is cleared");
  assert.equal(Number(after.total_spent), 0, "total spent is reversed too");
});

test("refuses to void a sale that is already voided", async () => {
  const saleId = await createSale();
  await asUser(ctx.userId, VOID_SALE, [ctx.businessId, saleId, "first void"]);
  await assert.rejects(
    asUser(ctx.userId, VOID_SALE, [ctx.businessId, saleId, "second void"]),
    /no longer be cancelled/i,
  );
});

test("refuses to void without a reason", async () => {
  const saleId = await createSale();
  await assert.rejects(
    asUser(ctx.userId, VOID_SALE, [ctx.businessId, saleId, "   "]),
    /why the sale is being cancelled/i,
  );
});

test("a cashier cannot void a sale (only an owner or manager)", async () => {
  const saleId = await createSale();

  // Add a cashier to the same business, then try to void as them.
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

  await assert.rejects(
    asUser(cashierId, VOID_SALE, [ctx.businessId, saleId, "cashier trying"]),
    /owner or manager/i,
  );
});
