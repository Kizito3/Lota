import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { queryPublic, withUser, type Db } from "@/library/db/pool";

export const INVOICE_PAGE_SIZE = 20;

const SELLERS = ["owner", "manager", "cashier"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// An invoice is overdue when it is still waiting for money after its due date (Lagos calendar).
const OVERDUE = `(i.status in ('unpaid', 'partially_paid') and i.due_date < (now() at time zone 'Africa/Lagos')::date)`;

type Query = <Row extends Record<string, unknown>>(text: string, values: unknown[]) => Promise<Row[]>;

const withDb =
  (db: Db): Query =>
  async (text, values) =>
    (await db.query(text, values)).rows as never;

const publicQuery: Query = (text, values) => queryPublic(text, values) as never;

/** Loads one invoice with its business, customer, lines and payments. `where` picks it by id or by share token. */
async function loadInvoice(run: Query, where: string, values: unknown[]): Promise<InvoiceDetail | null> {
  const rows = await run<Omit<InvoiceDetail, "items" | "payments" | "business" | "customer"> & Record<string, unknown>>(
    `select i.id, i.invoice_number as "invoiceNumber", i.status, i.issue_date::text as "issueDate",
            i.due_date::text as "dueDate", ${OVERDUE} as overdue, i.subtotal,
            i.discount_amount as "discountAmount", i.tax_amount as "taxAmount", i.total,
            i.amount_paid as "amountPaid", i.notes, i.terms, i.share_token as "shareToken",
            b.currency, b.id as "businessId", b.name as "businessName", b.address as "businessAddress",
            b.city as "businessCity", b.phone as "businessPhone", b.email as "businessEmail",
            b.logo_url as "businessLogoUrl", c.id as "customerId", c.name as "customerName",
            c.phone as "customerPhone", c.email as "customerEmail", c.address as "customerAddress"
     from invoices i
     join businesses b on b.id = i.business_id
     join customers c on c.business_id = i.business_id and c.id = i.customer_id
     where ${where}`,
    values,
  );
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;

  const [items, payments] = await Promise.all([
    run<InvoiceLine & Record<string, unknown>>(
      `select id, description, quantity, unit_price as "unitPrice", line_total as "lineTotal"
       from invoice_items where invoice_id = $1 order by id`,
      [row.id],
    ),
    run<InvoicePaymentRecord & Record<string, unknown>>(
      `select id, method, method_label as "methodLabel", amount, reference, created_at as "createdAt"
       from invoice_payments where invoice_id = $1 order by created_at, id`,
      [row.id],
    ),
  ]);

  return {
    id: row.id as string,
    invoiceNumber: row.invoiceNumber as string,
    status: row.status as InvoiceStatus,
    issueDate: row.issueDate as string,
    dueDate: row.dueDate as string,
    overdue: row.overdue as boolean,
    subtotal: row.subtotal as string,
    discountAmount: row.discountAmount as string,
    taxAmount: row.taxAmount as string,
    total: row.total as string,
    amountPaid: row.amountPaid as string,
    notes: row.notes as string | null,
    terms: row.terms as string | null,
    shareToken: row.shareToken as string,
    currency: row.currency as string,
    business: {
      name: row.businessName as string,
      address: row.businessAddress as string,
      city: row.businessCity as string | null,
      phone: row.businessPhone as string,
      email: row.businessEmail as string | null,
      logoUrl: row.businessLogoUrl as string | null,
    },
    customer: {
      id: row.customerId as string,
      name: row.customerName as string,
      phone: row.customerPhone as string | null,
      email: row.customerEmail as string | null,
      address: row.customerAddress as string | null,
    },
    items,
    payments,
  };
}

export const getInvoices = cache(async ({ businessId, q, filter, page = 1 }: GetInvoicesParams): Promise<InvoicePage> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);

    const where = ["i.business_id = $1"];
    const values: unknown[] = [businessId];
    const term = q?.trim();
    if (term) {
      values.push(`%${term.replace(/[\\%_]/g, "\\$&")}%`);
      where.push(`(i.invoice_number ilike $${values.length} or c.name ilike $${values.length})`);
    }
    if (filter === "open") where.push(`i.status in ('unpaid', 'partially_paid')`);
    if (filter === "overdue") where.push(OVERDUE);
    if (filter === "paid") where.push(`i.status = 'paid'`);
    if (filter === "void") where.push(`i.status = 'void'`);
    const clause = where.join(" and ");

    const counted = await db.query<{ total: number }>(
      `select count(*)::int as total from invoices i join customers c on c.business_id = i.business_id and c.id = i.customer_id where ${clause}`,
      values,
    );
    const total = counted.rows[0]?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / INVOICE_PAGE_SIZE));
    const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

    const { rows } = await db.query<InvoiceListItem>(
      `select i.id, i.invoice_number as "invoiceNumber", i.customer_id as "customerId", c.name as "customerName",
              i.status, i.issue_date::text as "issueDate", i.due_date::text as "dueDate", i.total,
              i.amount_paid as "amountPaid", ${OVERDUE} as overdue
       from invoices i
       join customers c on c.business_id = i.business_id and c.id = i.customer_id
       where ${clause}
       order by i.issue_date desc, i.created_at desc, i.id
       limit ${INVOICE_PAGE_SIZE} offset ${(current - 1) * INVOICE_PAGE_SIZE}`,
      values,
    );
    return { invoices: rows, page: current, pageCount, total };
  });
});

export const getInvoicesSummary = cache(async (businessId: string): Promise<InvoicesSummary> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);
    const { rows } = await db.query<InvoicesSummary>(
      `select (now() at time zone 'Africa/Lagos')::date::text as today,
              (count(*) filter (where i.status in ('unpaid', 'partially_paid')))::int as "openCount",
              coalesce(sum(i.total - i.amount_paid) filter (where i.status in ('unpaid', 'partially_paid')), 0) as "outstandingTotal",
              (count(*) filter (where ${OVERDUE}))::int as "overdueCount",
              coalesce(sum(i.total - i.amount_paid) filter (where ${OVERDUE}), 0) as "overdueTotal"
       from invoices i where i.business_id = $1`,
      [businessId],
    );
    return rows[0] ?? { today: "", openCount: 0, outstandingTotal: "0", overdueCount: 0, overdueTotal: "0" };
  });
});

export const getInvoice = cache(async (businessId: string, invoiceId: string): Promise<InvoiceDetail | null> => {
  if (!UUID.test(invoiceId)) return null;
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, SELLERS);
    return loadInvoice(withDb(db), `i.business_id = $1 and i.id = $2`, [businessId, invoiceId]);
  });
});

/** An invoice opened from its private link, by anyone. The link's token is the only key. */
export const getSharedInvoice = cache(async (token: string): Promise<InvoiceDetail | null> => {
  if (!UUID.test(token)) return null;
  return loadInvoice(publicQuery, `i.share_token = $1 and i.status <> 'draft' and not app.is_business_suspended(i.business_id)`, [token]);
});
