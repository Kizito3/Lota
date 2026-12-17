import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const PURCHASE_PAGE_SIZE = 20;

const STOCK_ROLES = ["owner", "manager", "inventory_manager"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Products with stock tracking, for building an order. Searched in the browser. */
export const getPurchaseProducts = cache(async (businessId: string): Promise<PurchaseProduct[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);
    const { rows } = await db.query<PurchaseProduct>(
      `select p.id, p.name, p.sku, p.unit, p.cost_price as "costPrice",
              coalesce(sum(bs.quantity), 0) as "stockQuantity"
       from products p
       left join branch_stock bs on bs.business_id = p.business_id and bs.product_id = p.id
       where p.business_id = $1 and p.archived_at is null and p.track_stock
       group by p.id
       order by lower(p.name)
       limit 1500`,
      [businessId],
    );
    return rows;
  });
});

export const getPurchases = cache(async ({ businessId, q, status, page = 1 }: GetPurchasesParams): Promise<PurchasePage> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);

    const where = ["po.business_id = $1"];
    const values: unknown[] = [businessId];
    const term = q?.trim();
    if (term) {
      values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
      where.push(`(po.po_number ilike $${values.length} or s.name ilike $${values.length})`);
    }
    if (status) {
      values.push(status);
      where.push(`po.status = $${values.length}::purchase_order_status`);
    }
    const filter = where.join(" and ");

    const counted = await db.query<{ total: number }>(
      `select count(*)::int as total from purchase_orders po join suppliers s on s.business_id = po.business_id and s.id = po.supplier_id where ${filter}`,
      values,
    );
    const total = counted.rows[0]?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / PURCHASE_PAGE_SIZE));
    const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

    const { rows } = await db.query<PurchaseListItem>(
      `select po.id, po.po_number as "poNumber", po.supplier_id as "supplierId", s.name as "supplierName",
              po.status, po.order_date::text as "orderDate", po.expected_date::text as "expectedDate",
              po.total, po.amount_paid as "amountPaid",
              (select count(*)::int from purchase_order_items i where i.purchase_order_id = po.id) as "itemCount"
       from purchase_orders po
       join suppliers s on s.business_id = po.business_id and s.id = po.supplier_id
       where ${filter}
       order by po.order_date desc, po.created_at desc, po.id
       limit ${PURCHASE_PAGE_SIZE} offset ${(current - 1) * PURCHASE_PAGE_SIZE}`,
      values,
    );
    return { purchases: rows, page: current, pageCount, total };
  });
});

export const getPurchasesSummary = cache(async (businessId: string): Promise<PurchasesSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);
    const { rows } = await db.query<PurchasesSummary>(
      `select (count(*) filter (where status in ('ordered', 'partially_received')))::int as "openCount",
              coalesce(sum(total) filter (
                where status <> 'cancelled'
                  and order_date >= date_trunc('month', (now() at time zone 'Africa/Lagos')::date)), 0) as "monthTotal",
              (count(*) filter (
                where status <> 'cancelled'
                  and order_date >= date_trunc('month', (now() at time zone 'Africa/Lagos')::date)))::int as "monthCount"
       from purchase_orders where business_id = $1`,
      [businessId],
    );
    return rows[0] ?? { openCount: 0, monthTotal: "0", monthCount: 0 };
  });
});

export const getPurchase = cache(async (businessId: string, purchaseId: string): Promise<PurchaseDetail | null> => {
  if (!UUID.test(purchaseId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);

    const { rows } = await db.query<Omit<PurchaseDetail, "items">>(
      `select po.id, po.po_number as "poNumber", po.supplier_id as "supplierId", s.name as "supplierName",
              s.phone as "supplierPhone", po.status, po.order_date::text as "orderDate",
              po.expected_date::text as "expectedDate", po.received_at as "receivedAt", po.total,
              po.amount_paid as "amountPaid", po.notes, pr.full_name as "createdByName"
       from purchase_orders po
       join suppliers s on s.business_id = po.business_id and s.id = po.supplier_id
       left join profiles pr on pr.id = po.created_by
       where po.business_id = $1 and po.id = $2`,
      [businessId, purchaseId],
    );
    const purchase = rows[0];
    if (!purchase) return null;

    const items = await db.query<PurchaseItem>(
      `select i.id, i.product_id as "productId", p.name as "productName", p.unit,
              i.quantity_ordered as "quantityOrdered", i.quantity_received as "quantityReceived",
              i.unit_cost as "unitCost", i.line_total as "lineTotal"
       from purchase_order_items i
       join products p on p.business_id = i.business_id and p.id = i.product_id
       where i.business_id = $1 and i.purchase_order_id = $2
       order by lower(p.name), i.id`,
      [businessId, purchaseId],
    );
    return { ...purchase, items: items.rows };
  });
});
