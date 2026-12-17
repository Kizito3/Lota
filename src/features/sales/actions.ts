"use server";

import { requireMembership } from "@/features/businesses/data";
import { getCustomerOptions } from "@/features/customers/api";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { getPosProducts } from "./api";
import { createSaleSchema, voidSaleSchema } from "./validation";

export async function createSaleAction({
  businessId,
  body: input,
}: CreateSaleParams): Promise<ActionResult<CreatedSale>> {
  return runAction(async (user) => {
    const body = createSaleSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner", "manager", "cashier"]);

      const created = await db.query<{ id: string }>(
        `select app.create_sale($1, null, $2, $3::jsonb, $4::jsonb, $5, $6) as id`,
        [
          businessId,
          body.customerId ?? null,
          JSON.stringify(body.items.map((item) => ({ product_id: item.productId, quantity: item.quantity }))),
          JSON.stringify(body.payments),
          body.discount ?? null,
          body.notes,
        ],
      );
      const id = created.rows[0]?.id;
      if (!id) throw new AppError("Could not record the sale.");

      const { rows } = await db.query<CreatedSale>(
        `select id, sale_number as "saleNumber", total from sales where id = $1`,
        [id],
      );
      const sale = rows[0];
      if (!sale) throw new AppError("Could not read back the sale.");
      return sale;
    });
  });
}

export async function voidSaleAction({
  businessId,
  saleId,
  reason,
}: VoidSaleParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = voidSaleSchema.parse({ reason });

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner", "manager"]);
      await db.query(`select app.void_sale($1, $2, $3)`, [businessId, saleId, body.reason]);
      return { id: saleId };
    });
  });
}

/** The products and customers for the sale screen, read fresh each time it opens. */
export async function loadPosDataAction(businessId: string): Promise<ActionResult<PosData>> {
  return runAction(async () => {
    const [products, customers] = await Promise.all([getPosProducts(businessId), getCustomerOptions(businessId)]);
    return { products, customers };
  });
}
