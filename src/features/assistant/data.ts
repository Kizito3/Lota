import "server-only";
import { requireMembership } from "@/features/businesses/data";
import { withUser } from "@/library/db/pool";

const ALL_ROLES = ["owner", "manager", "cashier", "inventory_manager"] as const;
const READ_LIMIT = 8;

/** Escapes the characters that mean something inside an ILIKE pattern. */
const like = (value: string) => `%${value.replace(/[\\%_]/g, "\\$&")}%`;

/**
 * Starts one assistant message: checks the user belongs to the business, counts the message
 * against the Business plan allowance (which also refuses other plans) and loads what the
 * assistant needs to know. Runs before the model is called, so a refused request costs nothing.
 */
export async function startMessage(userId: string, businessId: string): Promise<{ context: AssistantContext; remaining: number }> {
  return withUser(userId, async (db) => {
    await requireMembership(db, userId, businessId, ALL_ROLES);
    const used = await db.query<{ remaining: number }>(`select app.use_ai_message($1) as remaining`, [businessId]);

    const [business, expenseCategories, productCategories] = await Promise.all([
      db.query<{ name: string; currency: string }>(`select name, currency from businesses where id = $1`, [businessId]),
      db.query<{ id: string; name: string }>(`select id, name from expense_categories where business_id = $1 order by name`, [businessId]),
      db.query<{ id: string; name: string }>(`select id, name from product_categories where business_id = $1 order by name`, [businessId]),
    ]);

    return {
      remaining: used.rows[0]?.remaining ?? 0,
      context: {
        businessId,
        businessName: business.rows[0]?.name ?? "",
        currency: business.rows[0]?.currency ?? "NGN",
        expenseCategories: expenseCategories.rows,
        productCategories: productCategories.rows,
      },
    };
  });
}

export async function findProducts(userId: string, businessId: string, query: string | null) {
  return withUser(userId, async (db) => {
    const { rows } = await db.query(
      `select p.name, p.unit, p.selling_price::text as "sellingPrice", coalesce(sum(s.quantity), 0)::text as "inStock"
       from products p left join branch_stock s on s.product_id = p.id
       where p.business_id = $1 and p.archived_at is null and ($2::text is null or p.name ilike $2)
       group by p.id order by p.name limit ${READ_LIMIT}`,
      [businessId, query ? like(query) : null],
    );
    return rows;
  });
}

export async function lowStockProducts(userId: string, businessId: string) {
  return withUser(userId, async (db) => {
    const { rows } = await db.query(
      `select p.name, p.unit, coalesce(sum(s.quantity), 0)::text as "inStock", p.low_stock_threshold::text as "warnAt"
       from products p left join branch_stock s on s.product_id = p.id
       where p.business_id = $1 and p.archived_at is null and p.track_stock
       group by p.id having coalesce(sum(s.quantity), 0) <= p.low_stock_threshold
       order by coalesce(sum(s.quantity), 0) limit 10`,
      [businessId],
    );
    return rows;
  });
}

export async function findCustomers(userId: string, businessId: string, query: string) {
  return withUser(userId, async (db) => {
    const { rows } = await db.query(
      `select name, phone, outstanding_balance::text as "owes" from customers
       where business_id = $1 and archived_at is null and (name ilike $2 or phone ilike $2)
       order by name limit ${READ_LIMIT}`,
      [businessId, like(query)],
    );
    return rows;
  });
}

export async function customersOwing(userId: string, businessId: string) {
  return withUser(userId, async (db) => {
    const { rows } = await db.query(
      `select name, phone, outstanding_balance::text as "owes" from customers
       where business_id = $1 and archived_at is null and outstanding_balance > 0
       order by outstanding_balance desc limit 10`,
      [businessId],
    );
    return rows;
  });
}
