import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const PRODUCT_PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Total on hand across branches, as the list and the summary both need it. */
const STOCK_JOIN = `left join (
  select product_id, sum(quantity) as quantity from branch_stock group by product_id
) s on s.product_id = p.id`;

const LIST_COLUMNS = `p.id, p.name, p.sku, p.barcode, p.unit, p.image_url as "imageUrl",
  p.selling_price as "sellingPrice", p.cost_price as "costPrice",
  p.low_stock_threshold as "lowStockThreshold", p.track_stock as "trackStock",
  coalesce(s.quantity, 0) as "stockQuantity", p.category_id as "categoryId", c.name as "categoryName"`;

/** Products matching a search, category and stock filter, one page at a time. */
export const getProducts = cache(
  async ({ businessId, q, categoryId, stock, page = 1 }: GetProductsParams): Promise<ProductPage> => {
    const user = await requireUser();
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId);

      const where = ["p.business_id = $1", "p.archived_at is null"];
      const values: unknown[] = [businessId];
      const term = q?.trim();
      if (term) {
        values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
        where.push(`(p.name ilike $${values.length} or p.sku ilike $${values.length} or p.barcode ilike $${values.length})`);
      }
      if (categoryId && UUID.test(categoryId)) {
        values.push(categoryId);
        where.push(`p.category_id = $${values.length}`);
      }
      if (stock === "out") where.push(`p.track_stock and coalesce(s.quantity, 0) <= 0`);
      if (stock === "low") {
        where.push(`p.track_stock and coalesce(s.quantity, 0) > 0 and coalesce(s.quantity, 0) <= p.low_stock_threshold`);
      }
      const filter = where.join(" and ");

      const counted = await db.query<{ total: number }>(
        `select count(*)::int as total from products p ${STOCK_JOIN} where ${filter}`,
        values,
      );
      const total = counted.rows[0]?.total ?? 0;
      const pageCount = Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE));
      const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

      const { rows } = await db.query<ProductListItem>(
        `select ${LIST_COLUMNS}
         from products p
         ${STOCK_JOIN}
         left join product_categories c on c.id = p.category_id
         where ${filter}
         order by lower(p.name), p.id
         limit ${PRODUCT_PAGE_SIZE} offset ${(current - 1) * PRODUCT_PAGE_SIZE}`,
        values,
      );
      return { products: rows, page: current, pageCount, total };
    });
  },
);

/** Counts and stock value across the whole catalogue. */
export const getInventorySummary = cache(async (businessId: string): Promise<InventorySummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId);
    const { rows } = await db.query<InventorySummary>(
      `select count(*)::int as "productCount",
              count(*) filter (where p.track_stock and coalesce(s.quantity, 0) > 0
                                 and coalesce(s.quantity, 0) <= p.low_stock_threshold)::int as "lowStockCount",
              count(*) filter (where p.track_stock and coalesce(s.quantity, 0) <= 0)::int as "outOfStockCount",
              coalesce(sum(p.cost_price * coalesce(s.quantity, 0)) filter (where p.track_stock), 0) as "stockValue"
       from products p ${STOCK_JOIN}
       where p.business_id = $1 and p.archived_at is null`,
      [businessId],
    );
    return rows[0] ?? { productCount: 0, lowStockCount: 0, outOfStockCount: 0, stockValue: "0" };
  });
});

export const getProductCategories = cache(async (businessId: string): Promise<ProductCategory[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId);
    const { rows } = await db.query<ProductCategory>(
      `select id, name from product_categories where business_id = $1 order by lower(name)`,
      [businessId],
    );
    return rows;
  });
});

/** One product for the edit page, or null when it does not exist (or was archived). */
export const getProduct = cache(async (businessId: string, productId: string): Promise<ProductDetail | null> => {
  if (!UUID.test(productId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId);
    const { rows } = await db.query<ProductDetail>(
      `select ${LIST_COLUMNS}, p.description, p.created_at as "createdAt",
              (select id from branches where business_id = p.business_id and is_main) as "branchId"
       from products p
       ${STOCK_JOIN}
       left join product_categories c on c.id = p.category_id
       where p.business_id = $1 and p.id = $2 and p.archived_at is null`,
      [businessId, productId],
    );
    return rows[0] ?? null;
  });
});

/** The latest stock changes for a product, newest first. */
export const getStockMovements = cache(async (businessId: string, productId: string): Promise<StockMovement[]> => {
  if (!UUID.test(productId)) return [];
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, ["owner", "manager", "inventory_manager"]);
    const { rows } = await db.query<StockMovement>(
      `select m.id, m.type, m.quantity_change as "quantityChange", m.balance_after as "balanceAfter",
              m.reason, pr.full_name as "createdByName", m.created_at as "createdAt"
       from inventory_movements m
       left join profiles pr on pr.id = m.created_by
       where m.business_id = $1 and m.product_id = $2
       order by m.created_at desc, m.id
       limit 30`,
      [businessId, productId],
    );
    return rows;
  });
});
