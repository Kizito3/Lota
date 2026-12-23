// DB-level tests for tenant isolation (Row-Level Security). See db/tests/README.md.
//
// These prove that, through the normal app path (the naijabiz_app role + app.user_id set per
// request, as src/library/db/pool.ts does), a user who belongs to Business A can neither SEE nor
// CHANGE Business B's data. This is the guarantee that keeps one customer's data invisible to
// another. If an RLS policy is ever weakened, these tests go red before it reaches production.

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { client, resetAndMigrate, asUser, seedBusiness } from "./helpers.mjs";

before(async () => {
  await client.connect();
  await resetAndMigrate();
});
after(() => client.end());

// Two separate businesses, each owned by a different user, each with one product. Rolled back
// after every test so they stay isolated.
let a, b;
beforeEach(async () => {
  await client.query("rollback").catch(() => {});
  await client.query("begin");

  a = await seedBusiness("biz-a");
  b = await seedBusiness("biz-b");

  const {
    rows: [pa],
  } = await client.query(
    `insert into products(business_id, name, selling_price) values ($1, 'A-Rice', 1000) returning id`,
    [a.businessId],
  );
  const {
    rows: [pb],
  } = await client.query(
    `insert into products(business_id, name, selling_price) values ($1, 'B-Beans', 2000) returning id`,
    [b.businessId],
  );
  a.productId = pa.id;
  b.productId = pb.id;
});

test("a user sees only their own business's products", async () => {
  const { rows } = await asUser(a.userId, `select business_id, name from products order by name`);
  assert.equal(rows.length, 1, "user A should see exactly one product");
  assert.equal(rows[0].name, "A-Rice");
  assert.equal(rows[0].business_id, a.businessId);
});

test("a user cannot see another business's product, even by its id", async () => {
  const { rows } = await asUser(a.userId, `select id from products where id = $1`, [b.productId]);
  assert.equal(
    rows.length,
    0,
    "user A must not see Business B's product even when asking for it by id",
  );
});

test("a user cannot update another business's product (RLS hides the row)", async () => {
  const res = await asUser(a.userId, `update products set name = 'hacked' where id = $1`, [
    b.productId,
  ]);
  assert.equal(res.rowCount, 0, "the cross-tenant update must affect zero rows");

  // Confirm (back as the owner role) that Business B's product is untouched.
  const {
    rows: [row],
  } = await client.query(`select name from products where id = $1`, [b.productId]);
  assert.equal(row.name, "B-Beans");
});

test("a user cannot insert a row into another business (RLS WITH CHECK rejects it)", async () => {
  // product_categories has an RLS write policy but no billing-lock trigger, so RLS itself is what
  // rejects the row — making this a clean test of the WITH CHECK boundary.
  await assert.rejects(
    asUser(a.userId, `insert into product_categories(business_id, name) values ($1, 'sneaky')`, [
      b.businessId,
    ]),
    /row-level security/i,
    "inserting into Business B as a Business A user must be rejected by RLS",
  );
});

test("each user sees exactly their own data (positive control)", async () => {
  const seenByA = await asUser(a.userId, `select name from products`);
  const seenByB = await asUser(b.userId, `select name from products`);
  assert.deepEqual(
    seenByA.rows.map((r) => r.name),
    ["A-Rice"],
  );
  assert.deepEqual(
    seenByB.rows.map((r) => r.name),
    ["B-Beans"],
  );
});
