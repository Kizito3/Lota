import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";
import { AUDIT_AREAS } from "./labels";

export const AUDIT_PAGE_SIZE = 30;

const MANAGERS = ["owner", "manager"] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getAuditLog = cache(async ({ businessId, area, actorId, from, to, page = 1 }: GetAuditLogParams): Promise<AuditPage> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);

    const where = ["a.business_id = $1"];
    const values: unknown[] = [businessId];
    const add = (clause: (placeholder: string) => string, value: unknown) => {
      values.push(value);
      where.push(clause(`$${values.length}`));
    };

    const prefixes = AUDIT_AREAS.find((item) => item.value === area)?.prefixes;
    if (prefixes) add((p) => `a.action like any (${p}::text[])`, prefixes.map((prefix) => `${prefix}%`));
    if (actorId && UUID.test(actorId)) add((p) => `a.actor_id = ${p}`, actorId);
    if (from && DATE.test(from)) add((p) => `(a.created_at at time zone 'Africa/Lagos')::date >= ${p}::date`, from);
    if (to && DATE.test(to)) add((p) => `(a.created_at at time zone 'Africa/Lagos')::date <= ${p}::date`, to);
    const clause = where.join(" and ");

    const counted = await db.query<{ total: number }>(`select count(*)::int as total from audit_logs a where ${clause}`, values);
    const total = counted.rows[0]?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));
    const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);

    const { rows } = await db.query<AuditEntry>(
      `select a.id, a.action, a.entity_type as "entityType", a.entity_id as "entityId", pr.full_name as "actorName",
              a.created_at as "createdAt", a.before_data as "beforeData", a.after_data as "afterData"
       from audit_logs a left join profiles pr on pr.id = a.actor_id
       where ${clause}
       order by a.created_at desc, a.id
       limit ${AUDIT_PAGE_SIZE} offset ${(current - 1) * AUDIT_PAGE_SIZE}`,
      values,
    );
    return { entries: rows, page: current, pageCount, total };
  });
});

/** Everyone who has ever had access, for the "Who" filter. */
export const getAuditPeople = cache(async (businessId: string): Promise<AuditPerson[]> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, MANAGERS);
    const { rows } = await db.query<AuditPerson>(
      `select pr.id as "userId", pr.full_name as name
       from business_members m join profiles pr on pr.id = m.user_id
       where m.business_id = $1 order by pr.full_name`,
      [businessId],
    );
    return rows;
  });
});
