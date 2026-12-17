"use server";

import { requireMembership } from "@/features/businesses/data";
import { getSupplierOptions } from "@/features/suppliers/api";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { getPurchaseProducts } from "./api";
import { createPurchaseSchema, receivePurchaseSchema } from "./validation";

const STOCK_ROLES = ["owner", "manager", "inventory_manager"] as const;

/** Products and suppliers for the new-purchase screen, read fresh each time it opens. */
export async function loadPurchaseFormDataAction(businessId: string): Promise<ActionResult<PurchaseFormData>> {
  return runAction(async () => {
    const [products, suppliers] = await Promise.all([getPurchaseProducts(businessId), getSupplierOptions(businessId)]);
    return { products, suppliers };
  });
}

export async function createPurchaseAction({ businessId, body: input }: CreatePurchaseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = createPurchaseSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      const items = body.items.map((item) => ({ product_id: item.productId, quantity: item.quantity, unit_cost: item.unitCost }));
      const { rows } = await db.query<{ id: string }>(
        `select app.create_purchase_order($1, $2, $3::jsonb, $4::date, $5, $6) as id`,
        [businessId, body.supplierId, JSON.stringify(items), body.expectedDate, body.notes, body.receiveNow],
      );
      const id = rows[0]?.id;
      if (!id) throw new AppError("Could not save the order.");
      return { id };
    });
  });
}

export async function receivePurchaseAction({
  businessId,
  purchaseId,
  ...input
}: ReceivePurchaseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = receivePurchaseSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      const items = body.items ? JSON.stringify(body.items.map((item) => ({ item_id: item.itemId, quantity: item.quantity }))) : null;
      await db.query(`select app.receive_purchase_order($1, $2, $3::jsonb)`, [businessId, purchaseId, items]);
      return { id: purchaseId };
    });
  });
}

export async function cancelPurchaseAction({ businessId, purchaseId }: CancelPurchaseParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      await db.query(`select app.cancel_purchase_order($1, $2)`, [businessId, purchaseId]);
      return { id: purchaseId };
    });
  });
}
