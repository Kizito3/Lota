import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const SUPPLIER_PAGE_SIZE = 20;

const STOCK_ROLES = ["owner", "manager", "inventory_manager"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getSupplierOptions = cache(async (businessId: string): Promise<SupplierOption[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);
    const { rows } = await db.query<SupplierOption>(
      `select id, name from suppliers where business_id = $1 and archived_at is null order by lower(name) limit 1000`,
      [businessId],
    );
    return rows;
  });
});

export const getSuppliers = cache(async ({ businessId, q, owing, page = 1 }: GetSuppliersParams): Promise<SupplierPage> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);

    const where = ["s.business_id = $1", "s.archived_at is null"];
    const values: unknown[] = [businessId];
    const term = q?.trim();
    if (term) {
      values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
      where.push(`(s.name ilike $${values.length} or s.phone ilike $${values.length} or s.contact_name ilike $${values.length})`);
    }
    if (owing) where.push(`s.outstanding_balance > 0`);
    const filter = where.join(" and ");

    const counted = await db.query<{ total: number }>(`select count(*)::int as total from suppliers s where ${filter}`, values);
    const total = counted.rows[0]?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / SUPPLIER_PAGE_SIZE));
    const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

    const { rows } = await db.query<SupplierListItem>(
      `select s.id, s.name, s.contact_name as "contactName", s.phone,
              s.outstanding_balance as "outstandingBalance",
              (select max(po.order_date)::text from purchase_orders po
                where po.supplier_id = s.id and po.status <> 'cancelled') as "lastOrderDate"
       from suppliers s
       where ${filter}
       order by ${owing ? "s.outstanding_balance desc," : ""} lower(s.name), s.id
       limit ${SUPPLIER_PAGE_SIZE} offset ${(current - 1) * SUPPLIER_PAGE_SIZE}`,
      values,
    );
    return { suppliers: rows, page: current, pageCount, total };
  });
});

export const getSuppliersSummary = cache(async (businessId: string): Promise<SuppliersSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);
    const { rows } = await db.query<SuppliersSummary>(
      `select count(*)::int as "supplierCount",
              count(*) filter (where outstanding_balance > 0)::int as "owingCount",
              coalesce(sum(outstanding_balance), 0) as "totalOwed"
       from suppliers where business_id = $1 and archived_at is null`,
      [businessId],
    );
    return rows[0] ?? { supplierCount: 0, owingCount: 0, totalOwed: "0" };
  });
});

export const getSupplier = cache(async (businessId: string, supplierId: string): Promise<SupplierDetail | null> => {
  if (!UUID.test(supplierId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, STOCK_ROLES);

    const { rows } = await db.query<Omit<SupplierDetail, "purchases" | "payments">>(
      `select id, name, contact_name as "contactName", phone, email, address, notes,
              outstanding_balance as "outstandingBalance", created_at as "createdAt"
       from suppliers where business_id = $1 and id = $2 and archived_at is null`,
      [businessId, supplierId],
    );
    const supplier = rows[0];
    if (!supplier) return null;

    const [purchases, payments] = await Promise.all([
      db.query<SupplierPurchase>(
        `select id, po_number as "poNumber", status, order_date::text as "orderDate", total, amount_paid as "amountPaid"
         from purchase_orders where business_id = $1 and supplier_id = $2
         order by order_date desc, created_at desc, id limit 25`,
        [businessId, supplierId],
      ),
      db.query<SupplierPaymentRecord>(
        `select p.id, p.amount, p.method, p.method_label as "methodLabel", p.reference,
                po.po_number as "poNumber", p.paid_at as "paidAt", pr.full_name as "recordedByName"
         from supplier_payments p
         left join purchase_orders po on po.business_id = p.business_id and po.id = p.purchase_order_id
         left join profiles pr on pr.id = p.recorded_by
         where p.business_id = $1 and p.supplier_id = $2
         order by p.paid_at desc, p.id limit 25`,
        [businessId, supplierId],
      ),
    ]);
    return { ...supplier, purchases: purchases.rows, payments: payments.rows };
  });
});
