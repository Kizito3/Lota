"use server";

import { requireMembership } from "@/features/businesses/data";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { createCustomerSchema, customerPaymentSchema, updateCustomerSchema } from "./validation";

const SELLERS = ["owner", "manager", "cashier"] as const;

export async function createCustomerAction({
  businessId,
  body: input,
}: CreateCustomerParams): Promise<ActionResult<CustomerOption>> {
  return runAction(async (user) => {
    const body = createCustomerSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, SELLERS);
      const { rows } = await db.query<CustomerOption>(
        `insert into customers (business_id, name, phone, email, address, notes)
         values ($1, $2, $3, $4, $5, $6)
         returning id, name, phone, outstanding_balance as "outstandingBalance"`,
        [businessId, body.name, body.phone, body.email, body.address, body.notes],
      );
      const customer = rows[0];
      if (!customer) throw new AppError("Could not add the customer.");
      return customer;
    });
  });
}

export async function updateCustomerAction({
  businessId,
  customerId,
  body: input,
}: UpdateCustomerParams): Promise<ActionResult<CustomerOption>> {
  return runAction(async (user) => {
    const body = updateCustomerSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner", "manager"]);
      const { rows } = await db.query<CustomerOption>(
        `update customers set name = $3, phone = $4, email = $5, address = $6, notes = $7
         where business_id = $1 and id = $2 and archived_at is null
         returning id, name, phone, outstanding_balance as "outstandingBalance"`,
        [businessId, customerId, body.name, body.phone, body.email, body.address, body.notes],
      );
      const customer = rows[0];
      if (!customer) throw new AppError("Customer not found.");
      return customer;
    });
  });
}

/** Removes a customer from lists. Their past sales keep the name. Not allowed while they owe money. */
export async function archiveCustomerAction({
  businessId,
  customerId,
}: ArchiveCustomerParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner", "manager"]);

      const found = await db.query<{ owed: string }>(
        `select outstanding_balance as owed from customers
         where business_id = $1 and id = $2 and archived_at is null for update`,
        [businessId, customerId],
      );
      if (!found.rows[0]) throw new AppError("Customer not found.");
      if (Number(found.rows[0].owed) > 0) {
        throw new AppError("This customer still owes money. Record their payments before removing them.");
      }

      await db.query(`update customers set archived_at = now() where id = $1`, [customerId]);
      return { id: customerId };
    });
  });
}

/** A customer paying off some or all of what they owe. The oldest unpaid sales are settled first. */
export async function recordCustomerPaymentAction({
  businessId,
  customerId,
  ...input
}: RecordCustomerPaymentParams): Promise<ActionResult<RecordedCustomerPayment>> {
  return runAction(async (user) => {
    const body = customerPaymentSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, SELLERS);

      const recorded = await db.query<{ id: string }>(
        `select app.record_customer_payment($1, $2, $3, $4::payment_method, $5, $6, $7) as id`,
        [businessId, customerId, body.amount, body.method, body.label, body.reference, body.notes],
      );
      const id = recorded.rows[0]?.id;
      if (!id) throw new AppError("Could not record the payment.");

      const { rows } = await db.query<{ outstandingBalance: string }>(
        `select outstanding_balance as "outstandingBalance" from customers where id = $1`,
        [customerId],
      );
      return { id, outstandingBalance: rows[0]?.outstandingBalance ?? "0" };
    });
  });
}
