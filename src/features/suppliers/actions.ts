"use server";

import { requireMembership } from "@/features/businesses/data";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { supplierPaymentSchema, supplierSchema } from "./validation";

const STOCK_ROLES = ["owner", "manager", "inventory_manager"] as const;
const MANAGERS = ["owner", "manager"] as const;

export async function createSupplierAction({ businessId, body: input }: CreateSupplierParams): Promise<ActionResult<SupplierOption>> {
  return runAction(async (user) => {
    const body = supplierSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      await db.query(`select app.assert_feature($1, 'suppliers')`, [businessId]);
      const { rows } = await db.query<SupplierOption>(
        `insert into suppliers (business_id, name, contact_name, phone, email, address, notes)
         values ($1, $2, $3, $4, $5, $6, $7) returning id, name`,
        [businessId, body.name, body.contactName, body.phone, body.email, body.address, body.notes],
      );
      const supplier = rows[0];
      if (!supplier) throw new AppError("Could not add the supplier.");
      return supplier;
    });
  });
}

export async function updateSupplierAction({
  businessId,
  supplierId,
  body: input,
}: UpdateSupplierParams): Promise<ActionResult<SupplierOption>> {
  return runAction(async (user) => {
    const body = supplierSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      await db.query(`select app.assert_feature($1, 'suppliers')`, [businessId]);
      const { rows } = await db.query<SupplierOption>(
        `update suppliers set name = $3, contact_name = $4, phone = $5, email = $6, address = $7, notes = $8
         where business_id = $1 and id = $2 and archived_at is null returning id, name`,
        [businessId, supplierId, body.name, body.contactName, body.phone, body.email, body.address, body.notes],
      );
      const supplier = rows[0];
      if (!supplier) throw new AppError("Supplier not found.");
      return supplier;
    });
  });
}

/** Removes a supplier from lists. Old orders keep the name. Not allowed while you owe them money. */
export async function archiveSupplierAction({ businessId, supplierId }: ArchiveSupplierParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      const found = await db.query<{ owed: string }>(
        `select outstanding_balance as owed from suppliers where business_id = $1 and id = $2 and archived_at is null for update`,
        [businessId, supplierId],
      );
      if (!found.rows[0]) throw new AppError("Supplier not found.");
      if (Number(found.rows[0].owed) > 0) throw new AppError("You still owe this supplier. Record your payments before removing them.");
      const open = await db.query(
        `select 1 from purchase_orders where business_id = $1 and supplier_id = $2 and status in ('ordered', 'partially_received') limit 1`,
        [businessId, supplierId],
      );
      if (open.rowCount) throw new AppError("This supplier has an open order. Receive or cancel it first.");
      await db.query(`update suppliers set archived_at = now() where id = $1`, [supplierId]);
      return { id: supplierId };
    });
  });
}

/** Paying a supplier. The oldest delivered, unpaid orders are settled first. */
export async function recordSupplierPaymentAction({
  businessId,
  supplierId,
  ...input
}: RecordSupplierPaymentParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = supplierPaymentSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);
      await db.query(`select app.record_supplier_payment($1, $2, $3, $4::payment_method, $5, $6)`, [
        businessId,
        supplierId,
        body.amount,
        body.method,
        body.label,
        body.reference,
      ]);
      return { id: supplierId };
    });
  });
}
