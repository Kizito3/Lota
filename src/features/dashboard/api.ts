import "server-only";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

const FINANCIAL_ROLES: readonly MemberRole[] = ["owner", "manager"];
const CUSTOMER_ROLES: readonly MemberRole[] = ["owner", "manager", "cashier"];

interface SummaryRow {
  salesToday: string;
  transactionsToday: number;
  salesThisMonth: string;
  productCount: number;
  lowStockCount: number;
  customerCount: number;
  outstandingDebts: string;
}

/** Headline figures for a business. Figures the caller's role may not see come back as null. */
export async function getDashboardSummary(businessId: string): Promise<DashboardSummary> {
  const user = await requireUser();

  // Day and month boundaries are in Nigerian time (WAT), not the server's time zone.
  // Revenue is net of refunds and excludes voided sales. It is revenue, not profit.
  const { role, row } = await withUser(user.id, async (db) => {
    const memberRole = await requireMembership(db, user.id, businessId);
    const { rows } = await db.query<SummaryRow>(
      `with bounds as (
         select date_trunc('day', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos' as day_start,
                date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos' as month_start
       ),
       product_stock as (
         select p.id, p.low_stock_threshold, coalesce(sum(s.quantity), 0) as quantity
         from products p
         left join branch_stock s on s.product_id = p.id
         where p.business_id = $1 and p.archived_at is null and p.track_stock
         group by p.id
       )
       select
         (select coalesce(sum(s.total - s.amount_refunded), 0) from sales s, bounds b
           where s.business_id = $1 and s.status <> 'voided' and s.created_at >= b.day_start) as "salesToday",
         (select count(*)::int from sales s, bounds b
           where s.business_id = $1 and s.status <> 'voided' and s.created_at >= b.day_start) as "transactionsToday",
         (select coalesce(sum(s.total - s.amount_refunded), 0) from sales s, bounds b
           where s.business_id = $1 and s.status <> 'voided' and s.created_at >= b.month_start) as "salesThisMonth",
         (select count(*)::int from products where business_id = $1 and archived_at is null) as "productCount",
         (select count(*)::int from product_stock where quantity <= low_stock_threshold) as "lowStockCount",
         (select count(*)::int from customers where business_id = $1 and archived_at is null) as "customerCount",
         (select coalesce(sum(outstanding_balance), 0) from customers where business_id = $1) as "outstandingDebts"`,
      [businessId],
    );
    return { role: memberRole, row: rows[0] };
  });

  const canSeeFinancials = FINANCIAL_ROLES.includes(role);
  const canSeeCustomers = CUSTOMER_ROLES.includes(role);

  return {
    salesToday: canSeeFinancials ? (row?.salesToday ?? "0") : null,
    transactionsToday: canSeeFinancials ? (row?.transactionsToday ?? 0) : null,
    salesThisMonth: canSeeFinancials ? (row?.salesThisMonth ?? "0") : null,
    outstandingDebts: canSeeFinancials ? (row?.outstandingDebts ?? "0") : null,
    customerCount: canSeeCustomers ? (row?.customerCount ?? 0) : null,
    productCount: row?.productCount ?? 0,
    lowStockCount: row?.lowStockCount ?? 0,
  };
}
