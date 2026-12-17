import "server-only";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser, type Db } from "@/library/db/pool";

const MANAGERS = ["owner", "manager"] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

// Revenue counts every sale that was not voided. Dates are Lagos calendar days.
const SALE_DAY = `(s.created_at at time zone 'Africa/Lagos')::date`;

/** Valid dates in order, no longer than a year. Anything else falls back to the last 30 days. */
async function resolveRange(db: Db, from?: string, to?: string): Promise<ReportRange> {
  const { rows } = await db.query<ReportRange>(
    `with t as (select (now() at time zone 'Africa/Lagos')::date as today),
          r as (
            select t.today,
                   case when $2::text ~ '^\\d{4}-\\d{2}-\\d{2}$' then least($2::date, t.today) else t.today end as "to",
                   t.today - 29 as default_from
            from t
          )
     select today::text as today, "to"::text as "to",
            (case when $1::text ~ '^\\d{4}-\\d{2}-\\d{2}$' and $1::date <= "to" and "to" - $1::date < ${MAX_DAYS}
                  then $1::date else "to" - 29 end)::text as "from"
     from r`,
    [from && DATE.test(from) ? from : null, to && DATE.test(to) ? to : null],
  );
  return rows[0];
}

export async function getSalesReport({ businessId, from, to }: GetReportParams): Promise<SalesReport> {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);
    const range = await resolveRange(db, from, to);
    const values = [businessId, range.from, range.to];
    const inRange = `s.business_id = $1 and s.status <> 'voided' and ${SALE_DAY} between $2::date and $3::date`;

    const [totals, daily, top, received] = await Promise.all([
      db.query<{ salesCount: number; revenue: string; itemsSold: string }>(
        `select count(*)::int as "salesCount", coalesce(sum(s.total), 0) as revenue,
                coalesce((select sum(i.quantity) from sale_items i join sales x on x.business_id = i.business_id and x.id = i.sale_id
                          where x.business_id = $1 and x.status <> 'voided'
                            and (x.created_at at time zone 'Africa/Lagos')::date between $2::date and $3::date), 0) as "itemsSold"
         from sales s where ${inRange}`,
        values,
      ),
      db.query<SalesReport["daily"][number]>(
        `select d::date::text as date, coalesce(sum(s.total), 0) as total, count(s.id)::int as count
         from generate_series($2::date, $3::date, interval '1 day') d
         left join sales s on s.business_id = $1 and s.status <> 'voided' and ${SALE_DAY} = d::date
         group by d order by d`,
        values,
      ),
      db.query<SalesReport["topProducts"][number]>(
        `select i.product_name as name, sum(i.quantity) as quantity, sum(i.line_total) as revenue,
                sum(i.line_total - round(i.quantity * i.unit_cost, 2)) as profit
         from sale_items i join sales s on s.business_id = i.business_id and s.id = i.sale_id
         where ${inRange}
         group by i.product_id, i.product_name order by sum(i.line_total) desc, i.product_name limit 10`,
        values,
      ),
      db.query<SalesReport["received"][number]>(
        `select p.method, p.method_label as label, sum(p.amount) as amount
         from sale_payments p join sales s on s.business_id = p.business_id and s.id = p.sale_id
         where p.business_id = $1 and p.status = 'confirmed' and s.status <> 'voided'
           and (p.created_at at time zone 'Africa/Lagos')::date between $2::date and $3::date
         group by p.method, p.method_label order by sum(p.amount) desc`,
        values,
      ),
    ]);

    const { salesCount, revenue, itemsSold } = totals.rows[0];
    return {
      range,
      salesCount,
      revenue,
      averageSale: salesCount > 0 ? String(Math.round((Number(revenue) / salesCount) * 100) / 100) : "0",
      itemsSold,
      daily: daily.rows,
      topProducts: top.rows,
      received: received.rows,
    };
  });
}

export async function getProfitReport({ businessId, from, to }: GetReportParams): Promise<ProfitReport> {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);
    const range = await resolveRange(db, from, to);
    const values = [businessId, range.from, range.to];

    const [sales, expenses, byCategory] = await Promise.all([
      db.query<{ revenue: string; costOfGoods: string }>(
        `select coalesce(sum(s.total), 0) as revenue,
                coalesce(sum((select sum(round(i.quantity * i.unit_cost, 2)) from sale_items i
                              where i.business_id = s.business_id and i.sale_id = s.id)), 0) as "costOfGoods"
         from sales s
         where s.business_id = $1 and s.status <> 'voided' and ${SALE_DAY} between $2::date and $3::date`,
        values,
      ),
      db.query<{ total: string }>(
        `select coalesce(sum(amount), 0) as total from expenses
         where business_id = $1 and expense_date between $2::date and $3::date`,
        values,
      ),
      db.query<ProfitReport["expensesByCategory"][number]>(
        `select c.name as category, sum(e.amount) as amount
         from expenses e join expense_categories c on c.business_id = e.business_id and c.id = e.category_id
         where e.business_id = $1 and e.expense_date between $2::date and $3::date
         group by c.name order by sum(e.amount) desc, c.name`,
        values,
      ),
    ]);

    const { revenue, costOfGoods } = sales.rows[0];
    const kobo = (value: string) => Math.round(Number(value) * 100);
    const gross = kobo(revenue) - kobo(costOfGoods);
    const expensesTotal = expenses.rows[0].total;
    return {
      range,
      revenue,
      costOfGoods,
      grossProfit: (gross / 100).toFixed(2),
      grossMargin: kobo(revenue) > 0 ? ((gross / kobo(revenue)) * 100).toFixed(1) : null,
      expensesTotal,
      expensesByCategory: byCategory.rows,
      netProfit: ((gross - kobo(expensesTotal)) / 100).toFixed(2),
    };
  });
}

export async function getStockReport(businessId: string): Promise<StockReport> {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);
    const stock = `select p.id, p.name, p.unit, p.cost_price, p.selling_price, p.low_stock_threshold,
                          coalesce((select sum(b.quantity) from branch_stock b where b.business_id = p.business_id and b.product_id = p.id), 0) as quantity
                   from products p where p.business_id = $1 and p.archived_at is null and p.track_stock`;

    const [totals, items] = await Promise.all([
      db.query<Omit<StockReport, "items" | "potentialProfit">>(
        `with s as (${stock})
         select count(*)::int as "productCount",
                (count(*) filter (where quantity > 0 and quantity <= low_stock_threshold))::int as "lowStockCount",
                (count(*) filter (where quantity <= 0))::int as "outOfStockCount",
                coalesce(sum(greatest(quantity, 0) * cost_price), 0)::numeric(16,2) as "costValue",
                coalesce(sum(greatest(quantity, 0) * selling_price), 0)::numeric(16,2) as "retailValue"
         from s`,
        [businessId],
      ),
      db.query<StockReport["items"][number]>(
        `with s as (${stock})
         select id, name, unit, quantity, (greatest(quantity, 0) * cost_price)::numeric(16,2) as "costValue",
                (greatest(quantity, 0) * selling_price)::numeric(16,2) as "retailValue"
         from s where quantity > 0 order by greatest(quantity, 0) * cost_price desc, name limit 20`,
        [businessId],
      ),
    ]);

    const row = totals.rows[0];
    return {
      ...row,
      potentialProfit: ((Math.round(Number(row.retailValue) * 100) - Math.round(Number(row.costValue) * 100)) / 100).toFixed(2),
      items: items.rows,
    };
  });
}

export async function getDebtsReport(businessId: string): Promise<DebtsReport> {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);

    const [today, customers, suppliers, invoices] = await Promise.all([
      db.query<{ today: string }>(`select (now() at time zone 'Africa/Lagos')::date::text as today`),
      db.query<{ total: string; list: DebtsReport["customersOwing"] }>(
        `select coalesce(sum(outstanding_balance), 0) as total,
                coalesce((select json_agg(x) from (
                  select id, name, phone, outstanding_balance::text as balance from customers
                  where business_id = $1 and archived_at is null and outstanding_balance > 0
                  order by outstanding_balance desc, name limit 20) x), '[]'::json) as list
         from customers where business_id = $1 and archived_at is null and outstanding_balance > 0`,
        [businessId],
      ),
      db.query<{ total: string; list: DebtsReport["suppliersOwed"] }>(
        `select coalesce(sum(outstanding_balance), 0) as total,
                coalesce((select json_agg(x) from (
                  select id, name, outstanding_balance::text as balance from suppliers
                  where business_id = $1 and archived_at is null and outstanding_balance > 0
                  order by outstanding_balance desc, name limit 20) x), '[]'::json) as list
         from suppliers where business_id = $1 and archived_at is null and outstanding_balance > 0`,
        [businessId],
      ),
      db.query<{ count: number; total: string }>(
        `select count(*)::int as count, coalesce(sum(total - amount_paid), 0) as total from invoices
         where business_id = $1 and status in ('unpaid', 'partially_paid')
           and due_date < (now() at time zone 'Africa/Lagos')::date`,
        [businessId],
      ),
    ]);

    return {
      today: today.rows[0].today,
      customersOwingTotal: customers.rows[0].total,
      customersOwing: customers.rows[0].list,
      suppliersOwedTotal: suppliers.rows[0].total,
      suppliersOwed: suppliers.rows[0].list,
      overdueInvoicesCount: invoices.rows[0].count,
      overdueInvoicesTotal: invoices.rows[0].total,
    };
  });
}
