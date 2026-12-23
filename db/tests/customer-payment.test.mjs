// DB-level tests for the `app.record_customer_payment` PostgreSQL function. See db/tests/README.md.
//
// Collecting a debt touches several rows at once: the payment, the customer's balance, and the
// unpaid sales it settles (oldest first). These tests lock that behaviour in.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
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

  const { userId, businessId, branchId } = await seedBusiness("debt");
  const {
    rows: [prod],
  } = await client.query(
    `insert into products(business_id, name, selling_price, track_stock)
     values ($1, 'Rice', 1000, true) returning id`,
    [businessId],
  );
  await client.query(
    `insert into branch_stock(business_id, branch_id, product_id, quantity) values ($1, $2, $3, 100)`,
    [businessId, branchId, prod.id],
  );
  await client.query(
    `insert into document_sequences(business_id, doc_type, prefix, next_value) values ($1, 'sale', 'S', 1)`,
    [businessId],
  );
  const {
    rows: [cust],
  } = await client.query(
    `insert into customers(business_id, name) values ($1, 'Mama Nkechi') returning id`,
    [businessId],
  );

  ctx = { userId, businessId, productId: prod.id, customerId: cust.id };
});

const items = (quantity) => JSON.stringify([{ product_id: ctx.productId, quantity }]);
const payments = (amount) => JSON.stringify(amount > 0 ? [{ method: "cash", amount }] : []);
const CREATE_SALE = `select app.create_sale($1, null, $2, $3::jsonb, $4::jsonb, $5, $6) as id`;
const RECORD_PAYMENT = `select app.record_customer_payment($1, $2, $3, $4, $5, $6, $7) as id`;

/** Records a credit sale of `quantity` × 1000 for the test customer, having paid `paid`. */
async function creditSale(quantity, paid) {
  const res = await asUser(ctx.userId, CREATE_SALE, [
    ctx.businessId,
    ctx.customerId,
    items(quantity),
    payments(paid),
    null,
    null,
  ]);
  return res.rows[0].id;
}

function pay(amount) {
  return asUser(ctx.userId, RECORD_PAYMENT, [
    ctx.businessId,
    ctx.customerId,
    amount,
    "cash",
    null,
    null,
    null,
  ]);
}

async function balance() {
  const {
    rows: [row],
  } = await client.query(`select outstanding_balance from customers where id = $1`, [
    ctx.customerId,
  ]);
  return Number(row.outstanding_balance);
}

test("paying off the full debt clears the balance and settles the sale", async () => {
  const saleId = await creditSale(3, 0); // owes 3000
  assert.equal(await balance(), 3000);

  await pay(3000);

  assert.equal(await balance(), 0, "the balance should be cleared");
  const {
    rows: [sale],
  } = await client.query(`select amount_paid, payment_status from sales where id = $1`, [saleId]);
  assert.equal(Number(sale.amount_paid), 3000);
  assert.equal(sale.payment_status, "paid");
});

test("a partial payment reduces the balance and leaves the sale partially paid", async () => {
  const saleId = await creditSale(3, 0); // owes 3000
  await pay(1000);

  assert.equal(await balance(), 2000, "2000 should remain owing");
  const {
    rows: [sale],
  } = await client.query(`select amount_paid, payment_status from sales where id = $1`, [saleId]);
  assert.equal(Number(sale.amount_paid), 1000);
  assert.equal(sale.payment_status, "partially_paid");
});

test("cannot pay more than the customer owes", async () => {
  await creditSale(3, 0); // owes 3000
  await assert.rejects(pay(4000), /only owe/i);
});

test("cannot record a payment for a customer who owes nothing", async () => {
  // The customer has no credit sales, so their balance is 0.
  await assert.rejects(pay(100), /does not owe anything/i);
});

test("a payment settles the oldest unpaid sale first (FIFO)", async () => {
  const older = await creditSale(2, 0); // owes 2000
  const newer = await creditSale(1, 0); // owes 1000
  // Sales created in one transaction share a timestamp, so force a clear order for the test.
  await client.query(`update sales set created_at = now() - interval '2 hours' where id = $1`, [
    older,
  ]);
  await client.query(`update sales set created_at = now() - interval '1 hour' where id = $1`, [
    newer,
  ]);
  assert.equal(await balance(), 3000);

  await pay(2500); // should fully clear the older sale (2000), then 500 toward the newer one

  assert.equal(await balance(), 500);
  const {
    rows: [o],
  } = await client.query(`select amount_paid, payment_status from sales where id = $1`, [older]);
  const {
    rows: [n],
  } = await client.query(`select amount_paid, payment_status from sales where id = $1`, [newer]);
  assert.equal(o.payment_status, "paid", "the older sale is fully settled first");
  assert.equal(Number(n.amount_paid), 500, "only the leftover 500 reaches the newer sale");
  assert.equal(n.payment_status, "partially_paid");
});
