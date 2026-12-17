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

/** Chart and list data for the dashboard, limited to what the caller's role may see. */
export async function getDashboardInsights(businessId: string): Promise<DashboardInsights> {
  const user = await requireUser();

  return withUser(user.id, async (db) => {
    const role = await requireMembership(db, user.id, businessId);
    const financial = FINANCIAL_ROLES.includes(role);
    const sells = CUSTOMER_ROLES.includes(role);
    const day = `(s.created_at at time zone 'Africa/Lagos')::date`;
    const today = `(now() at time zone 'Africa/Lagos')::date`;

    const [todayRow, daily, lastMonth, top, low, recent] = await Promise.all([
      db.query<{ today: string }>(`select ${today}::text as today`),
      financial
        ? db.query<{ date: string; total: string; count: number }>(
            `select d::date::text as date, coalesce(sum(s.total - s.amount_refunded), 0) as total, count(s.id)::int as count
             from generate_series(${today} - 13, ${today}, interval '1 day') d
             left join sales s on s.business_id = $1 and s.status <> 'voided' and ${day} = d::date
             group by d order by d`,
            [businessId],
          )
        : null,
      financial
        ? db.query<{ total: string }>(
            `select coalesce(sum(s.total - s.amount_refunded), 0) as total from sales s
             where s.business_id = $1 and s.status <> 'voided'
               and date_trunc('month', s.created_at at time zone 'Africa/Lagos')
                   = date_trunc('month', now() at time zone 'Africa/Lagos') - interval '1 month'`,
            [businessId],
          )
        : null,
      financial
        ? db.query<{ name: string; quantity: string; revenue: string }>(
            `select i.product_name as name, sum(i.quantity) as quantity, sum(i.line_total) as revenue
             from sale_items i join sales s on s.business_id = i.business_id and s.id = i.sale_id
             where s.business_id = $1 and s.status <> 'voided' and ${day} > ${today} - 30
             group by i.product_id, i.product_name order by sum(i.line_total) desc, i.product_name limit 5`,
            [businessId],
          )
        : null,
      db.query<{ id: string; name: string; unit: string; quantity: string; threshold: string }>(
        `select p.id, p.name, p.unit, q.quantity, p.low_stock_threshold as threshold
         from products p
         cross join lateral (select coalesce(sum(b.quantity), 0) as quantity from branch_stock b
                             where b.business_id = p.business_id and b.product_id = p.id) q
         where p.business_id = $1 and p.archived_at is null and p.track_stock and q.quantity <= p.low_stock_threshold
         order by q.quantity, p.name limit 6`,
        [businessId],
      ),
      sells
        ? db.query<{ id: string; saleNumber: string; customerName: string | null; total: string; createdAt: string; voided: boolean }>(
            `select s.id, s.sale_number as "saleNumber", c.name as "customerName", s.total,
                    s.created_at as "createdAt", (s.status = 'voided') as voided
             from sales s left join customers c on c.business_id = s.business_id and c.id = s.customer_id
             where s.business_id = $1 order by s.created_at desc limit 5`,
            [businessId],
          )
        : null,
    ]);

    return {
      today: todayRow.rows[0].today,
      daily: daily?.rows ?? null,
      salesLastMonth: lastMonth ? lastMonth.rows[0].total : null,
      topProducts: top?.rows ?? null,
      lowStock: low.rows,
      recentSales: recent?.rows ?? null,
    };
  });
}
