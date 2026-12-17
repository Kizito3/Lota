"use server";

import { randomUUID } from "node:crypto";
import { requireMembership } from "@/features/businesses/data";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { createUploadUrl, deleteObject, IMAGE_TYPES, keyFromPublicUrl, publicUrlFor } from "@/library/storage";
import {
  adjustStockSchema,
  categoryNameSchema,
  createProductSchema,
  imageUploadSchema,
  updateProductSchema,
} from "./validation";

const STOCK_ROLES = ["owner", "manager", "inventory_manager"] as const;

const imageFolder = (businessId: string) => `businesses/${businessId}/products/`;

/** An image must be one this business uploaded, so nobody can point a product at another's file. */
function checkImageUrl(businessId: string, imageUrl: string | undefined) {
  if (imageUrl === undefined) return;
  const key = keyFromPublicUrl(imageUrl);
  if (!key || !key.startsWith(imageFolder(businessId)) || key.slice(imageFolder(businessId).length).includes("/")) {
    throw new AppError("That image was not uploaded here. Please upload it again.");
  }
}

/** Removes a replaced image from storage. A failure here must not undo a product change. */
async function removeImage(imageUrl: string | null) {
  const key = keyFromPublicUrl(imageUrl);
  if (!key) return;
  try {
    await deleteObject(key);
  } catch {
    // The file stays in storage unreferenced; the product itself saved correctly.
  }
}

const PRODUCT_READBACK = `select p.id, p.name, p.sku, p.barcode, p.unit, p.selling_price as "sellingPrice",
        p.cost_price as "costPrice", p.low_stock_threshold as "lowStockThreshold",
        coalesce(sum(s.quantity), 0) as "stockQuantity", p.created_at as "createdAt"
 from products p
 left join branch_stock s on s.product_id = p.id
 where p.id = $1
 group by p.id`;

export async function createProductAction({
  businessId,
  body: input,
}: CreateProductParams): Promise<ActionResult<CreatedProduct>> {
  return runAction(async (user) => {
    const body = createProductSchema.parse(input);
    checkImageUrl(businessId, body.imageUrl);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);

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

      if (body.imageUrl) {
        await db.query(`update products set image_url = $2 where id = $1`, [id, body.imageUrl]);
      }

      const { rows } = await db.query<CreatedProduct>(PRODUCT_READBACK, [id]);
      const product = rows[0];
      if (!product) throw new AppError("Could not read back the new product.");
      return product;
    });
  });
}

export async function updateProductAction({
  businessId,
  productId,
  body: input,
}: UpdateProductParams): Promise<ActionResult<CreatedProduct>> {
  return runAction(async (user) => {
    const body = updateProductSchema.parse(input);
    checkImageUrl(businessId, body.imageUrl);

    const { product, previousImage } = await withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);

      const before = await db.query<{ imageUrl: string | null }>(
        `select image_url as "imageUrl" from products
         where business_id = $1 and id = $2 and archived_at is null for update`,
        [businessId, productId],
      );
      if (!before.rows[0]) throw new AppError("Product not found.");

      await db.query(
        `update products set
           name = $3, selling_price = $4, cost_price = coalesce($5, 0),
           low_stock_threshold = coalesce($6, 0), unit = coalesce($7, 'pcs'),
           sku = $8, barcode = $9, description = $10, category_id = $11, image_url = $12
         where business_id = $1 and id = $2`,
        [
          businessId,
          productId,
          body.name,
          body.sellingPrice,
          body.costPrice ?? null,
          body.lowStockThreshold ?? null,
          body.unit,
          body.sku,
          body.barcode,
          body.description,
          body.categoryId ?? null,
          body.imageUrl ?? null,
        ],
      );
      await db.query(
        `insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
         values ($1, $2, 'product.updated', 'product', $3, $4)`,
        [businessId, user.id, productId, { name: body.name, selling_price: body.sellingPrice, cost_price: body.costPrice ?? "0" }],
      );

      const { rows } = await db.query<CreatedProduct>(PRODUCT_READBACK, [productId]);
      const row = rows[0];
      if (!row) throw new AppError("Could not read back the product.");
      return { product: row, previousImage: before.rows[0].imageUrl };
    });

    if (previousImage && previousImage !== (body.imageUrl ?? null)) await removeImage(previousImage);
    return product;
  });
}

/** Hides a product from the catalogue. Its sales and stock history stay, so past records still add up. */
export async function archiveProductAction({
  businessId,
  productId,
}: ArchiveProductParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);

      const { rowCount } = await db.query(
        `update products set archived_at = now()
         where business_id = $1 and id = $2 and archived_at is null`,
        [businessId, productId],
      );
      if (!rowCount) throw new AppError("Product not found.");

      await db.query(
        `insert into audit_logs (business_id, actor_id, action, entity_type, entity_id)
         values ($1, $2, 'product.archived', 'product', $3)`,
        [businessId, user.id, productId],
      );
      return { id: productId };
    });
  });
}

export async function adjustStockAction({
  businessId,
  productId,
  ...input
}: AdjustStockParams): Promise<ActionResult<AdjustedStock>> {
  return runAction(async (user) => {
    const body = adjustStockSchema.parse(input);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      const { rows } = await db.query<AdjustedStock>(
        `select app.adjust_stock($1, $2, null, $3, $4, $5) as "stockQuantity"`,
        [businessId, productId, body.mode, body.quantity, body.reason],
      );
      const result = rows[0];
      if (!result) throw new AppError("Could not change the stock.");
      return result;
    });
  });
}

export async function createCategoryAction({
  businessId,
  name,
}: CreateCategoryParams): Promise<ActionResult<ProductCategory>> {
  return runAction(async (user) => {
    const categoryName = categoryNameSchema.parse(name);

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, STOCK_ROLES);
      const { rows } = await db.query<ProductCategory>(
        `insert into product_categories (business_id, name) values ($1, $2) returning id, name`,
        [businessId, categoryName],
      );
      const category = rows[0];
      if (!category) throw new AppError("Could not add the category.");
      return category;
    });
  });
}

/** Signs a one-off upload for a product photo. The browser then sends the file straight to storage. */
export async function createProductImageUploadAction({
  businessId,
  ...input
}: ProductImageUploadParams): Promise<ActionResult<ProductImageUpload>> {
  return runAction(async (user) => {
    const { contentType, size } = imageUploadSchema.parse(input);

    await withUser(user.id, (db) => requireMembership(db, user.id, businessId, STOCK_ROLES));

    const key = `${imageFolder(businessId)}${randomUUID()}.${IMAGE_TYPES[contentType]}`;
    return {
      uploadUrl: createUploadUrl({ key, contentType, contentLength: size }),
      imageUrl: publicUrlFor(key),
    };
  });
}
