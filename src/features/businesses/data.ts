import "server-only";
import { z } from "zod";
import type { Db } from "@/library/db/pool";
import { AppError } from "@/library/db/errors";

/** Shared SQL for businesses, used by `api.ts` (reads) and `actions.ts` (writes). */

interface BusinessRow {
  id: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  logoUrl: string | null;
  phone: string;
  email: string | null;
  address: string;
  city: string | null;
  state: string | null;
  currency: string;
  allowNegativeStock: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
}

const businessIdSchema = z.uuid();

/**
 * Confirms the user is an active member of the business, optionally with one of `roles`,
 * and returns their role. The database enforces the same rules through RLS; this gives a
 * clear message early.
 */
export async function requireMembership(
  db: Db,
  userId: string,
  businessId: string,
  roles?: readonly MemberRole[],
): Promise<MemberRole> {
  const parsed = businessIdSchema.safeParse(businessId);
  if (!parsed.success) throw new AppError("Business not found.");

  const { rows } = await db.query<{ role: MemberRole }>(
    `select role from business_members
     where business_id = $1 and user_id = $2 and status = 'active'`,
    [parsed.data, userId],
  );
  const role = rows[0]?.role;
  if (!role) throw new AppError("Business not found.");
  if (roles && !roles.includes(role)) throw new AppError("Your role does not have access to this.");
  return role;
}

export async function fetchBusiness(db: Db, businessId: string, role: MemberRole): Promise<Business> {
  const business = await db.query<BusinessRow>(
    `select id, name, slug, category, logo_url as "logoUrl", phone, email, address, city, state,
            currency, allow_negative_stock as "allowNegativeStock",
            onboarding_completed_at is not null as "onboardingCompleted", created_at as "createdAt"
     from businesses where id = $1`,
    [businessId],
  );
  const row = business.rows[0];
  if (!row) throw new AppError("Business not found.");

  const plan = await db.query<BusinessPlan>(
    `select bp.plan_code as code, p.name, bp.status, bp.max_branches as "maxBranches",
            bp.max_products as "maxProducts", p.max_customers as "maxCustomers", bp.max_staff as "maxStaff", bp.features,
            st.writable, st.trial_ends_at as "trialEndsAt", st.current_period_end as "currentPeriodEnd",
            st.cancel_at_period_end as "cancelAtPeriodEnd", st.billing_interval as "billingInterval"
     from app.business_plan($1) bp
     join plans p on p.code = bp.plan_code
     cross join app.billing_state($1) st`,
    [businessId],
  );

  return { ...row, role, plan: plan.rows[0] ?? null };
}
