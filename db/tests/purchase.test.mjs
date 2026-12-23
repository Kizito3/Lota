// DB-level tests for the purchase-order functions. See db/tests/README.md.
//
// Receiving goods is what adds stock, records the cost, and makes the business owe the supplier —
// all in one step. These tests lock that in, plus cancelling and paying a supplier. They need the
// "suppliers" plan feature, which the Business-plan trial from seedBusiness provides.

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

  const { userId, businessId } = await seedBusiness("po");
  const {
    rows: [prod],
  } = await client.query(
    `insert into products(business_id, name, selling_price, track_stock) values ($1, 'Rice', 1000, true) returning id`,
    [businessId],
  );
  const {
    rows: [sup],
  } = await client.query(
    `insert into suppliers(business_id, name) values ($1, 'Dangote') returning id`,
    [businessId],
  );
  await client.query(
    `insert into document_sequences(business_id, doc_type, prefix, next_value) values ($1, 'purchase_order', 'PO', 1)`,
    [businessId],
  );

  ctx = { userId, businessId, productId: prod.id, supplierId: sup.id };
});

const poItems = (quantity, cost) =>
  JSON.stringify([{ product_id: ctx.productId, quantity, unit_cost: cost }]);
const CREATE_PO = `select app.create_purchase_order($1, $2, $3::jsonb, $4, $5, $6) as id`;
const RECEIVE_PO = `select app.receive_purchase_order($1, $2, $3::jsonb)`;
const CANCEL_PO = `select app.cancel_purchase_order($1, $2)`;
const PAY_SUPPLIER = `select app.record_supplier_payment($1, $2, $3, $4, $5, $6)`;

/** Places an order for `qty` × `cost`. With receive=true the goods arrive immediately. */
async function createOrder({ qty = 10, cost = 600, receive = false } = {}) {
  const res = await asUser(ctx.userId, CREATE_PO, [
    ctx.businessId,
    ctx.supplierId,
    poItems(qty, cost),
    null,
    null,
    receive,
  ]);
  return res.rows[0].id;
}

async function stockQty() {
  const {
    rows: [row],
  } = await client.query(`select quantity from branch_stock where product_id = $1`, [
    ctx.productId,
  ]);
  return row ? Number(row.quantity) : 0;
}

async function supplierOwed() {
  const {
    rows: [row],
  } = await client.query(`select outstanding_balance from suppliers where id = $1`, [
    ctx.supplierId,
  ]);
  return Number(row.outstanding_balance);
}

test("receiving an order adds stock, sets the cost, and makes us owe the supplier", async () => {
  const poId = await createOrder({ qty: 10, cost: 600, receive: true });

  assert.equal(await stockQty(), 10, "10 units land in stock");
  assert.equal(await supplierOwed(), 6000, "we owe 10 × 600");

  const {
    rows: [po],
  } = await client.query(`select status from purchase_orders where id = $1`, [poId]);
  assert.equal(po.status, "received");

  const {
    rows: [prod],
  } = await client.query(`select cost_price from products where id = $1`, [ctx.productId]);
  assert.equal(Number(prod.cost_price), 600, "the product's cost is updated to what we paid");

  const {
    rows: [mv],
  } = await client.query(
    `select quantity_change, balance_after from inventory_movements where product_id = $1 and type = 'purchase'`,
    [ctx.productId],
  );
  assert.equal(Number(mv.quantity_change), 10);
  assert.equal(Number(mv.balance_after), 10);
});

test("receiving part of an order leaves it partially received", async () => {
  const poId = await createOrder({ qty: 10, cost: 600, receive: false });
  const {
    rows: [item],
  } = await client.query(`select id from purchase_order_items where purchase_order_id = $1`, [
    poId,
  ]);

  await asUser(ctx.userId, RECEIVE_PO, [
    ctx.businessId,
    poId,
    JSON.stringify([{ item_id: item.id, quantity: 4 }]),
  ]);

  assert.equal(await stockQty(), 4, "only the 4 received land in stock");
  assert.equal(await supplierOwed(), 2400, "we owe only for what arrived (4 × 600)");

  const {
    rows: [po],
  } = await client.query(`select status from purchase_orders where id = $1`, [poId]);
  assert.equal(po.status, "partially_received");
});

test("cancels an order that has nothing delivered", async () => {
  const poId = await createOrder({ receive: false });
  await asUser(ctx.userId, CANCEL_PO, [ctx.businessId, poId]);

  const {
    rows: [po],
  } = await client.query(`select status from purchase_orders where id = $1`, [poId]);
  assert.equal(po.status, "cancelled");
});

test("cannot cancel an order that has already been received", async () => {
  const poId = await createOrder({ receive: true });
  await assert.rejects(asUser(ctx.userId, CANCEL_PO, [ctx.businessId, poId]), /nothing delivered/i);
});

test("paying a supplier reduces what we owe them", async () => {
  const poId = await createOrder({ qty: 10, cost: 600, receive: true }); // owe 6000
  await asUser(ctx.userId, PAY_SUPPLIER, [
    ctx.businessId,
    ctx.supplierId,
    2000,
    "cash",
    null,
    null,
  ]);

  assert.equal(await supplierOwed(), 4000, "6000 owed minus 2000 paid");
  const {
    rows: [po],
  } = await client.query(`select amount_paid from purchase_orders where id = $1`, [poId]);
  assert.equal(Number(po.amount_paid), 2000);
});
