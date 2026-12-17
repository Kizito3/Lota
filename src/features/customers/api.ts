import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

export const CUSTOMER_PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SELLERS = ["owner", "manager", "cashier"] as const;

/** Customers to choose from when making a sale, by name. */
export const getCustomerOptions = cache(async (businessId: string): Promise<CustomerOption[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);
    const { rows } = await db.query<CustomerOption>(
      `select id, name, phone, outstanding_balance as "outstandingBalance"
       from customers
       where business_id = $1 and archived_at is null
       order by lower(name)
       limit 1000`,
      [businessId],
    );
    return rows;
  });
});

/** Customers matching a search, one page at a time. Debtors come largest debt first. */
export const getCustomers = cache(
  async ({ businessId, q, owing, page = 1 }: GetCustomersParams): Promise<CustomerPage> => {
    const user = await requireUser();
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, SELLERS);

      const where = ["c.business_id = $1", "c.archived_at is null"];
      const values: unknown[] = [businessId];
      const term = q?.trim();
      if (term) {
        values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
        where.push(`(c.name ilike $${values.length} or c.phone ilike $${values.length})`);
      }
      if (owing) where.push(`c.outstanding_balance > 0`);
      const filter = where.join(" and ");

      const counted = await db.query<{ total: number }>(
        `select count(*)::int as total from customers c where ${filter}`,
        values,
      );
      const total = counted.rows[0]?.total ?? 0;
      const pageCount = Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE));
      const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

      const { rows } = await db.query<CustomerListItem>(
        `select c.id, c.name, c.phone, c.email, c.total_spent as "totalSpent",
                c.outstanding_balance as "outstandingBalance",
                (select max(s.created_at) from sales s
                  where s.customer_id = c.id and s.status <> 'voided') as "lastPurchaseAt"
         from customers c
         where ${filter}
         order by ${owing ? "c.outstanding_balance desc," : ""} lower(c.name), c.id
         limit ${CUSTOMER_PAGE_SIZE} offset ${(current - 1) * CUSTOMER_PAGE_SIZE}`,
        values,
      );
      return { customers: rows, page: current, pageCount, total };
    });
  },
);

export const getCustomersSummary = cache(async (businessId: string): Promise<CustomersSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);
    const { rows } = await db.query<CustomersSummary>(
      `select count(*)::int as "customerCount",
              count(*) filter (where outstanding_balance > 0)::int as "owingCount",
              coalesce(sum(outstanding_balance), 0) as "totalOwed"
       from customers where business_id = $1 and archived_at is null`,
      [businessId],
    );
    return rows[0] ?? { customerCount: 0, owingCount: 0, totalOwed: "0" };
  });
});

/** One customer with their latest sales and debt payments, or null when there is no such customer. */
export const getCustomer = cache(async (businessId: string, customerId: string): Promise<CustomerDetail | null> => {
  if (!UUID.test(customerId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);

    const { rows } = await db.query<Omit<CustomerDetail, "sales" | "payments">>(
      `select id, name, phone, email, address, notes, total_spent as "totalSpent",
              outstanding_balance as "outstandingBalance", created_at as "createdAt"
       from customers where business_id = $1 and id = $2 and archived_at is null`,
      [businessId, customerId],
    );
    const customer = rows[0];
    if (!customer) return null;

    const [sales, payments] = await Promise.all([
      db.query<CustomerSale>(
        `select id, sale_number as "saleNumber", total, amount_paid as "amountPaid", status,
                payment_status as "paymentStatus", created_at as "createdAt"
         from sales where business_id = $1 and customer_id = $2
         order by created_at desc, id limit 25`,
        [businessId, customerId],
      ),
      db.query<CustomerPaymentRecord>(
        `select p.id, p.amount, p.method, p.method_label as "methodLabel", p.reference, p.notes,
                pr.full_name as "receivedByName", p.created_at as "createdAt"
         from customer_payments p
         left join profiles pr on pr.id = p.received_by
         where p.business_id = $1 and p.customer_id = $2
         order by p.created_at desc, p.id limit 25`,
        [businessId, customerId],
      ),
    ]);
    return { ...customer, sales: sales.rows, payments: payments.rows };
  });
});
