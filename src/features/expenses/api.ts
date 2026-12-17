import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const EXPENSE_PAGE_SIZE = 20;

const MANAGERS = ["owner", "manager"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const getExpenseCategories = cache(async (businessId: string): Promise<ExpenseCategory[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);
    const { rows } = await db.query<ExpenseCategory>(
      `select id, name from expense_categories where business_id = $1 order by lower(name)`,
      [businessId],
    );
    return rows;
  });
});

/** Expenses matching the filters, newest first, one page at a time. */
export const getExpenses = cache(
  async ({ businessId, q, categoryId, from, to, page = 1 }: GetExpensesParams): Promise<ExpensePage> => {
    const user = await requireUser();
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, MANAGERS);

      const where = ["e.business_id = $1"];
      const values: unknown[] = [businessId];
      const term = q?.trim();
      if (term) {
        values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
        where.push(`e.description ilike $${values.length}`);
      }
      if (categoryId && UUID.test(categoryId)) {
        values.push(categoryId);
        where.push(`e.category_id = $${values.length}`);
      }
      if (from && DATE.test(from)) {
        values.push(from);
        where.push(`e.expense_date >= $${values.length}::date`);
      }
      if (to && DATE.test(to)) {
        values.push(to);
        where.push(`e.expense_date <= $${values.length}::date`);
      }
      const filter = where.join(" and ");

      const counted = await db.query<{ total: number; sum: string }>(
        `select count(*)::int as total, coalesce(sum(e.amount), 0) as sum from expenses e where ${filter}`,
        values,
      );
      const total = counted.rows[0]?.total ?? 0;
      const pageCount = Math.max(1, Math.ceil(total / EXPENSE_PAGE_SIZE));
      const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

      const { rows } = await db.query<ExpenseListItem>(
        `select e.id, e.description, e.amount, e.method, e.method_label as "methodLabel",
                e.expense_date::text as "expenseDate", e.category_id as "categoryId",
                c.name as "categoryName", p.full_name as "recordedByName"
         from expenses e
         join expense_categories c on c.business_id = e.business_id and c.id = e.category_id
         left join profiles p on p.id = e.recorded_by
         where ${filter}
         order by e.expense_date desc, e.created_at desc, e.id
         limit ${EXPENSE_PAGE_SIZE} offset ${(current - 1) * EXPENSE_PAGE_SIZE}`,
        values,
      );
      return { expenses: rows, page: current, pageCount, total, filteredTotal: counted.rows[0]?.sum ?? "0" };
    });
  },
);

/** Today's and this month's spending, in Lagos time, with this month split by category. */
export const getExpensesSummary = cache(async (businessId: string): Promise<ExpensesSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);

    const totals = await db.query<Omit<ExpensesSummary, "monthByCategory">>(
      `with d as (select (now() at time zone 'Africa/Lagos')::date as today)
       select d.today::text as "today",
              coalesce(sum(e.amount) filter (where e.expense_date = d.today), 0) as "todayTotal",
              coalesce(sum(e.amount) filter (where e.expense_date >= date_trunc('month', d.today)), 0) as "monthTotal",
              (count(*) filter (where e.expense_date >= date_trunc('month', d.today)))::int as "monthCount",
              coalesce(sum(e.amount) filter (
                where e.expense_date >= date_trunc('month', d.today) - interval '1 month'
                  and e.expense_date < date_trunc('month', d.today)), 0) as "lastMonthTotal"
       from d left join expenses e on e.business_id = $1
       group by d.today`,
      [businessId],
    );
    const byCategory = await db.query<CategoryTotal>(
      `select c.id as "categoryId", c.name, sum(e.amount) as total
       from expenses e
       join expense_categories c on c.business_id = e.business_id and c.id = e.category_id
       where e.business_id = $1
         and e.expense_date >= date_trunc('month', (now() at time zone 'Africa/Lagos')::date)
       group by c.id, c.name
       order by sum(e.amount) desc, c.name
       limit 8`,
      [businessId],
    );
    const row = totals.rows[0];
    return {
      today: row?.today ?? "",
      todayTotal: row?.todayTotal ?? "0",
      monthTotal: row?.monthTotal ?? "0",
      monthCount: row?.monthCount ?? 0,
      lastMonthTotal: row?.lastMonthTotal ?? "0",
      monthByCategory: byCategory.rows,
    };
  });
});
