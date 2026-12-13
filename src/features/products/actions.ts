"use server";

import { requireMembership } from "@/features/businesses/data";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { createProductSchema } from "./validation";

export async function createProductAction({
  businessId,
  body: input,
}: CreateProductParams): Promise<ActionResult<CreatedProduct>> {
  return runAction(async (user) => {
    const body = createProductSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner", "manager", "inventory_manager"]);

      const created = await db.query<{ id: string }>(
        `select app.create_product($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) as id`,
        [
          businessId,
          body.name,
          body.sellingPrice,
          body.costPrice ?? null,
          body.openingQuantity ?? null,
          body.lowStockThreshold ?? null,
          body.unit,
          body.sku,
          body.barcode,
          body.description,
          body.categoryId ?? null,
          body.branchId ?? null,
        ],
      );
      const id = created.rows[0]?.id;
      if (!id) throw new AppError("Could not create the product.");

      const { rows } = await db.query<CreatedProduct>(
        `select p.id, p.name, p.sku, p.barcode, p.unit, p.selling_price as "sellingPrice",
                p.cost_price as "costPrice", p.low_stock_threshold as "lowStockThreshold",
                coalesce(sum(s.quantity), 0) as "stockQuantity", p.created_at as "createdAt"
         from products p
         left join branch_stock s on s.product_id = p.id
         where p.id = $1
         group by p.id`,
        [id],
      );
      const product = rows[0];
      if (!product) throw new AppError("Could not read back the new product.");
      return product;
    });
  });
}
