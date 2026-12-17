"use server";

import { requireMembership } from "@/features/businesses/data";
import { getCustomerOptions } from "@/features/customers/api";
import { getPosProducts } from "@/features/sales/api";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { invoicePaymentSchema, invoiceSchema, voidInvoiceSchema } from "./validation";

const SELLERS = ["owner", "manager", "cashier"] as const;
const MANAGERS = ["owner", "manager"] as const;

/** Products and customers for the new-invoice screen, read fresh each time it opens. */
export async function loadInvoiceFormDataAction(businessId: string): Promise<ActionResult<InvoiceFormData>> {
  return runAction(async () => {
    const [products, customers] = await Promise.all([getPosProducts(businessId), getCustomerOptions(businessId)]);
    return { products, customers };
  });
}

export async function createInvoiceAction({ businessId, body: input }: CreateInvoiceParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = invoiceSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, SELLERS);
      const items = body.items.map((item) => ({
        product_id: item.productId,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unitPrice,
      }));
      const { rows } = await db.query<{ id: string }>(
        `select app.create_invoice($1, $2, $3::jsonb, $4, $5, $6::date, $7::date, $8, $9) as id`,
        [businessId, body.customerId, JSON.stringify(items), body.discount, body.taxRate, body.issueDate, body.dueDate, body.notes, body.terms],
      );
      const id = rows[0]?.id;
      if (!id) throw new AppError("Could not create the invoice.");
      return { id };
    });
  });
}

export async function recordInvoicePaymentAction({
  businessId,
  invoiceId,
  ...input
}: RecordInvoicePaymentParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = invoicePaymentSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, SELLERS);
      await db.query(`select app.record_invoice_payment($1, $2, $3, $4::payment_method, $5, $6)`, [
        businessId,
        invoiceId,
        body.amount,
        body.method,
        body.label,
        body.reference,
      ]);
      return { id: invoiceId };
    });
  });
}

export async function voidInvoiceAction({ businessId, invoiceId, ...input }: VoidInvoiceParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = voidInvoiceSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      await db.query(`select app.void_invoice($1, $2, $3)`, [businessId, invoiceId, body.reason]);
      return { id: invoiceId };
    });
  });
}
