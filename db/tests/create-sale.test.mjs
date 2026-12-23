// DB-level tests for the `app.create_sale` PostgreSQL function. See db/tests/README.md.
//
// These run the real migrations into a THROWAWAY database and call the SQL function exactly the
// way the app does (the naijabiz_app role + app.user_id), then check the outcomes. They catch
// logic bugs AND schema drift (e.g. a renamed column) before a user ever hits them.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { client, resetAndMigrate, asUser, seedBusiness } from "./helpers.mjs";

before(async () => {
  await client.connect();
  await resetAndMigrate();
});
after(() => client.end());

// Each test gets a fresh business + product inside a transaction that is rolled back afterwards,
// so tests never affect each other and nothing is left behind.
let ctx;
beforeEach(async () => {
  await client.query("rollback").catch(() => {}); // clear any transaction left by the prior test
  await client.query("begin");

  const { userId, businessId, branchId } = await seedBusiness("sale");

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
  // next_document_number() UPDATEs this row and raises NB404 if it is missing, so seed it.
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

  ctx = { userId, businessId, productId: prod.id, customerId: cust.id };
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
