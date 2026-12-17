import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const SALE_PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SELLERS = ["owner", "manager", "cashier"] as const;

/** Start of a Nigerian calendar day, as a timestamp. */
const DAY_START = (placeholder: string) => `(${placeholder}::date)::timestamp at time zone 'Africa/Lagos'`;

/** Products the sale screen can sell. The screen searches them in the browser, so it can answer as you type. */
export const getPosProducts = cache(async (businessId: string): Promise<PosProduct[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);
    const { rows } = await db.query<PosProduct>(
      `select p.id, p.name, p.sku, p.barcode, p.unit, p.image_url as "imageUrl",
              p.selling_price as "sellingPrice", p.track_stock as "trackStock",
              coalesce(s.quantity, 0) as "stockQuantity"
       from products p
       left join (select product_id, sum(quantity) as quantity from branch_stock group by product_id) s
         on s.product_id = p.id
       where p.business_id = $1 and p.archived_at is null
       order by lower(p.name)
       limit 1500`,
      [businessId],
    );
    return rows;
  });
});

/** Sales matching the filters, newest first. A cashier sees only the sales they made. */
export const getSales = cache(
  async ({ businessId, q, status, from, to, page = 1 }: GetSalesParams): Promise<SalePage> => {
    const user = await requireUser();
    return withUser(user.id, async (db) => {
      const role = await requireMembership(db, user.id, businessId, SELLERS);

      const where = ["s.business_id = $1"];
      const values: unknown[] = [businessId];
      if (role === "cashier") {
        values.push(user.id);
        where.push(`s.cashier_id = $${values.length}`);
      }
      const term = q?.trim();
      if (term) {
        values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
        where.push(`(s.sale_number ilike $${values.length} or c.name ilike $${values.length} or c.phone ilike $${values.length})`);
      }
      if (status === "completed" || status === "voided") {
        values.push(status);
        where.push(`s.status = $${values.length}`);
      }
      if (from && DATE.test(from)) {
        values.push(from);
        where.push(`s.created_at >= ${DAY_START(`$${values.length}`)}`);
      }
      if (to && DATE.test(to)) {
        values.push(to);
        where.push(`s.created_at < ${DAY_START(`$${values.length}`)} + interval '1 day'`);
      }
      const filter = where.join(" and ");
      const join = `left join customers c on c.id = s.customer_id`;

      const counted = await db.query<{ total: number }>(
        `select count(*)::int as total from sales s ${join} where ${filter}`,
        values,
      );
      const total = counted.rows[0]?.total ?? 0;
      const pageCount = Math.max(1, Math.ceil(total / SALE_PAGE_SIZE));
      const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

      const { rows } = await db.query<SaleListItem>(
        `select s.id, s.sale_number as "saleNumber", c.name as "customerName", pr.full_name as "cashierName",
                s.total, s.amount_paid as "amountPaid", s.status, s.payment_status as "paymentStatus",
                (select count(*)::int from sale_items i where i.sale_id = s.id) as "itemCount",
                s.created_at as "createdAt"
         from sales s
         ${join}
         left join profiles pr on pr.id = s.cashier_id
         where ${filter}
         order by s.created_at desc, s.id
         limit ${SALE_PAGE_SIZE} offset ${(current - 1) * SALE_PAGE_SIZE}`,
        values,
      );
      return { sales: rows, page: current, pageCount, total };
    });
  },
);

/** Takings so far today (Nigerian time), excluding cancelled sales. */
export const getSalesSummary = cache(async (businessId: string): Promise<SalesSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    const role = await requireMembership(db, user.id, businessId, SELLERS);
    const { rows } = await db.query<SalesSummary>(
      `select count(*)::int as "todayCount",
              coalesce(sum(total), 0) as "todayTotal",
              coalesce(sum(amount_paid), 0) as "todayCollected",
              coalesce(sum(total - amount_paid), 0) as "todayOnCredit"
       from sales
       where business_id = $1 and status <> 'voided'
         and ($2::boolean or cashier_id = $3)
         and created_at >= (now() at time zone 'Africa/Lagos')::date::timestamp at time zone 'Africa/Lagos'`,
      [businessId, role !== "cashier", user.id],
    );
    return rows[0] ?? { todayCount: 0, todayTotal: "0", todayCollected: "0", todayOnCredit: "0" };
  });
});

/** One sale with its lines and payments, or null when it does not exist or the user may not see it. */
export const getSale = cache(async (businessId: string, saleId: string): Promise<SaleDetail | null> => {
  if (!UUID.test(saleId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    const role = await requireMembership(db, user.id, businessId, SELLERS);

    const { rows } = await db.query<Omit<SaleDetail, "items" | "payments">>(
      `select s.id, s.sale_number as "saleNumber", s.status, s.payment_status as "paymentStatus",
              s.subtotal, s.discount_amount as "discountAmount", s.total, s.amount_paid as "amountPaid",
              s.notes, s.void_reason as "voidReason", s.voided_at as "voidedAt", s.created_at as "createdAt",
              pr.full_name as "cashierName", c.id as "customerId", c.name as "customerName",
              c.phone as "customerPhone"
       from sales s
       left join profiles pr on pr.id = s.cashier_id
       left join customers c on c.id = s.customer_id
       where s.business_id = $1 and s.id = $2 and ($3::boolean or s.cashier_id = $4)`,
      [businessId, saleId, role !== "cashier", user.id],
    );
    const sale = rows[0];
    if (!sale) return null;

    const [items, payments] = await Promise.all([
      db.query<SaleLine>(
        `select id, product_name as "productName", quantity, unit_price as "unitPrice", line_total as "lineTotal"
         from sale_items where sale_id = $1 order by product_name, id`,
        [saleId],
      ),
      db.query<SalePayment>(
        `select id, method, method_label as "methodLabel", amount, reference, created_at as "createdAt"
         from sale_payments where sale_id = $1 order by created_at, id`,
        [saleId],
      ),
    ]);
    return { ...sale, items: items.rows, payments: payments.rows };
  });
});
