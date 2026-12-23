// DB-level tests for the invoice functions (create / pay / void). See db/tests/README.md.
//
// Invoices are billing documents: they compute totals (with discount + tax), can be paid in parts,
// and can only be cancelled while nothing has been paid. They need the "invoices" plan feature,
// which the Business-plan trial from seedBusiness provides.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { client, resetAndMigrate, asUser, seedBusiness } from "./helpers.mjs";

before(async () => {
  await client.connect();
  await resetAndMigrate();
});
after(() => client.end());

// Yesterday / +30 days, so the "issue date can't be in the future" check always passes regardless
// of the test machine's timezone.
const DAY = 86_400_000;
const issue = new Date(Date.now() - DAY).toISOString().slice(0, 10);
const due = new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10);

let ctx;
beforeEach(async () => {
  await client.query("rollback").catch(() => {});
  await client.query("begin");

  const { userId, businessId } = await seedBusiness("inv");
  const {
    rows: [cust],
  } = await client.query(
    `insert into customers(business_id, name) values ($1, 'Acme Ltd') returning id`,
    [businessId],
  );
  await client.query(
    `insert into document_sequences(business_id, doc_type, prefix, next_value) values ($1, 'invoice', 'INV', 1)`,
    [businessId],
  );

  ctx = { userId, businessId, customerId: cust.id };
});

// Two lines of 2 × 5000 = 10000 subtotal unless overridden.
const defaultItems = JSON.stringify([
  { description: "Design work", quantity: 2, unit_price: 5000 },
]);
const CREATE_INVOICE = `select app.create_invoice($1, $2, $3::jsonb, $4, $5, $6::date, $7::date, $8, $9) as id`;
const RECORD_INVOICE_PAYMENT = `select app.record_invoice_payment($1, $2, $3, $4, $5, $6)`;
const VOID_INVOICE = `select app.void_invoice($1, $2, $3)`;

async function createInvoice({ items = defaultItems, discount = 0, taxRate = 0 } = {}) {
  const res = await asUser(ctx.userId, CREATE_INVOICE, [
    ctx.businessId,
    ctx.customerId,
    items,
    discount,
    taxRate,
    issue,
    due,
    null,
    null,
  ]);
  return res.rows[0].id;
}

function payInvoice(invoiceId, amount) {
  return asUser(ctx.userId, RECORD_INVOICE_PAYMENT, [
    ctx.businessId,
    invoiceId,
    amount,
    "cash",
    null,
    null,
  ]);
}

test("creating an invoice computes the totals and starts unpaid", async () => {
  const id = await createInvoice({ taxRate: 7.5 }); // subtotal 10000, tax 750, total 10750

  const {
    rows: [inv],
  } = await client.query(
    `select subtotal, discount_amount, tax_amount, total, amount_paid, status from invoices where id = $1`,
    [id],
  );
  assert.equal(Number(inv.subtotal), 10000);
  assert.equal(Number(inv.tax_amount), 750, "7.5% tax on 10000");
  assert.equal(Number(inv.total), 10750);
  assert.equal(Number(inv.amount_paid), 0);
  assert.equal(inv.status, "unpaid");

  const {
    rows: [{ count }],
  } = await client.query(`select count(*)::int from invoice_items where invoice_id = $1`, [id]);
  assert.equal(count, 1, "the line item is recorded");
});

test("recording a partial payment updates the balance and status", async () => {
  const id = await createInvoice(); // total 10000
  await payInvoice(id, 4000);

  const {
    rows: [inv],
  } = await client.query(`select amount_paid, status from invoices where id = $1`, [id]);
  assert.equal(Number(inv.amount_paid), 4000);
  assert.equal(inv.status, "partially_paid");
});

test("paying the full balance marks the invoice paid", async () => {
  const id = await createInvoice(); // total 10000
  await payInvoice(id, 10000);

  const {
    rows: [inv],
  } = await client.query(`select amount_paid, status from invoices where id = $1`, [id]);
  assert.equal(Number(inv.amount_paid), 10000);
  assert.equal(inv.status, "paid");
});

test("cannot pay more than is due", async () => {
  const id = await createInvoice(); // total 10000
  await assert.rejects(payInvoice(id, 12000), /still due/i);
});

test("voids an unpaid invoice", async () => {
  const id = await createInvoice();
  await asUser(ctx.userId, VOID_INVOICE, [ctx.businessId, id, "sent in error"]);

  const {
    rows: [inv],
  } = await client.query(`select status from invoices where id = $1`, [id]);
  assert.equal(inv.status, "void");
});

test("cannot void an invoice that has a payment on it", async () => {
  const id = await createInvoice(); // total 10000
  await payInvoice(id, 4000); // now partially paid
  await assert.rejects(
    asUser(ctx.userId, VOID_INVOICE, [ctx.businessId, id, "too late"]),
    /cannot be cancelled/i,
  );
});
