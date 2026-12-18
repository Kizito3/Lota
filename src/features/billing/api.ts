import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";

/** The plans on offer and the business's payment history. Owner only. */
export const getBillingOverview = cache(async (businessId: string): Promise<BillingOverview> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, ["owner"]);

    const [plans, payments] = await Promise.all([
      db.query<PlanOption>(
        `select code, name, price_monthly::text as "priceMonthly", price_biannual::text as "priceBiannual", price_annual::text as "priceAnnual", max_staff as "maxStaff",
                max_products as "maxProducts", max_customers as "maxCustomers", max_branches as "maxBranches", features
         from plans where is_active order by sort_order`,
      ),
      db.query<SubscriptionPayment>(
        `select sp.id, p.name as "planName", sp.billing_interval as "billingInterval", sp.amount::text as amount, sp.status, sp.reference,
                sp.paid_at as "paidAt", sp.created_at as "createdAt"
         from subscription_payments sp join plans p on p.code = sp.plan_code
         where sp.business_id = $1 and sp.status <> 'pending'
         order by coalesce(sp.paid_at, sp.created_at) desc
         limit 24`,
        [businessId],
      ),
    ]);
    return { plans: plans.rows, payments: payments.rows };
  });
});
