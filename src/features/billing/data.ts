import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { AppError } from "@/library/db/errors";
import { queryPublic } from "@/library/db/pool";
import { INTERVAL_INFO, parseInterval, priceFor } from "@/library/billing-intervals";
import { paystack, paystackMode } from "@/library/paystack";

/**
 * Billing work that runs with the owner connection, outside any user: starting a checkout and
 * applying what Paystack tells us. The same functions serve the customer returning from
 * checkout and the webhook, so a payment is applied once whichever arrives first.
 */

const uuid = z.uuid();
const MINIMUM_PLAN_AMOUNT_KOBO = 1;

interface PlanRow {
  code: string;
  name: string;
  priceMonthly: string;
  priceBiannual: string;
  priceAnnual: string;
}

async function getPlan(planCode: string): Promise<PlanRow> {
  const rows = await queryPublic<PlanRow>(
    `select code, name, price_monthly::text as "priceMonthly", price_biannual::text as "priceBiannual",
            price_annual::text as "priceAnnual" from plans where code = $1 and is_active`,
    [planCode],
  );
  if (!rows[0]) throw new AppError("That plan does not exist.");
  return rows[0];
}

const toKobo = (naira: string) => Math.round(Number(naira) * 100);

/** The name of a plan on Paystack: "LOTA Growth" for monthly, "LOTA Growth (year)" for the others. */
function providerPlanName(plan: PlanRow, interval: BillingInterval): string {
  return interval === "monthly" ? `LOTA ${plan.name}` : `LOTA ${plan.name} (${INTERVAL_INFO[interval].per})`;
}

/** The Paystack plan for one of ours at one interval. Found or created the first time it is needed. */
export async function ensureProviderPlan(planCode: string, interval: BillingInterval): Promise<string> {
  const mode = paystackMode();
  const saved = await queryPublic<{ code: string }>(
    `select paystack_plan_code as code from paystack_plans where plan_code = $1 and billing_interval = $2 and mode = $3`,
    [planCode, interval, mode],
  );
  if (saved[0]) return saved[0].code;

  const plan = await getPlan(planCode);
  const amount = toKobo(priceFor(plan, interval));

  // Reuse a plan already made by hand in the Paystack dashboard: same name, price and interval.
  const existing = await paystack<{ plan_code: string; name: string; amount: number; interval: string; currency: string }[]>(
    `/plan?perPage=100&interval=${interval}&amount=${amount}`,
  );
  const match = existing.find(
    (item) =>
      item.currency === "NGN" && item.interval === interval && item.amount === amount && item.name.toLowerCase().includes(plan.name.toLowerCase()),
  );
  const code =
    match?.plan_code ??
    (await paystack<{ plan_code: string }>("/plan", {
      method: "POST",
      body: { name: providerPlanName(plan, interval), amount, interval, currency: "NGN" },
    })).plan_code;

  await queryPublic(
    `insert into paystack_plans (plan_code, billing_interval, mode, paystack_plan_code) values ($1, $2, $3, $4) on conflict do nothing`,
    [planCode, interval, mode, code],
  );
  return code;
}

/** Records a pending payment and asks Paystack for a checkout page. */
export async function createCheckout(input: { businessId: string; slug: string; email: string; planCode: string; interval: BillingInterval; siteUrl: string }): Promise<string> {
  const providerPlan = await ensureProviderPlan(input.planCode, input.interval);
  const reference = `lota_${randomBytes(14).toString("hex")}`;

  const rows = await queryPublic<{ amount: string }>(`select app.begin_payment($1, $2, $3, $4)::text as amount`, [
    input.businessId,
    input.planCode,
    reference,
    input.interval,
  ]);
  const amount = toKobo(rows[0].amount);
  if (amount < MINIMUM_PLAN_AMOUNT_KOBO) throw new AppError("That plan cannot be paid for online.");

  try {
    const data = await paystack<{ authorization_url: string }>("/transaction/initialize", {
      method: "POST",
      body: {
        email: input.email,
        amount,
        currency: "NGN",
        plan: providerPlan,
        reference,
        callback_url: `${input.siteUrl}/app/${input.slug}/billing`,
        metadata: { business_id: input.businessId, plan_code: input.planCode, interval: input.interval },
      },
    });
    return data.authorization_url;
  } catch (error) {
    await queryPublic(`update subscription_payments set status = 'failed', updated_at = now() where reference = $1`, [reference]);
    throw error;
  }
}

function readMetadata(data: PaystackChargeData): { business_id?: string; plan_code?: string; interval?: string } {
  return data.metadata && typeof data.metadata === "object" ? data.metadata : {};
}

/** Which of our plans, and at which interval, a Paystack plan stands for. */
async function planFromProvider(providerPlanCode: string | undefined): Promise<{ planCode: string; interval: BillingInterval } | null> {
  if (!providerPlanCode) return null;
  const rows = await queryPublic<{ planCode: string; interval: string }>(
    `select plan_code as "planCode", billing_interval as interval from paystack_plans where paystack_plan_code = $1 and mode = $2`,
    [providerPlanCode, paystackMode()],
  );
  return rows[0] ? { planCode: rows[0].planCode, interval: parseInterval(rows[0].interval) } : null;
}

/** After a first payment, finds the Paystack subscription it created, so it can be cancelled later. */
async function findSubscription(data: PaystackChargeData) {
  const customerId = data.customer?.id;
  const providerPlan = data.plan?.plan_code;
  if (!customerId || !providerPlan) return null;
  try {
    const list = await paystack<PaystackSubscriptionData[]>(`/subscription?customer=${customerId}&perPage=20`);
    return list.find((item) => item.plan?.plan_code === providerPlan && item.status === "active") ?? null;
  } catch {
    return null;
  }
}

/**
 * Applies a successful charge: marks the payment paid and the subscription active for another
 * period (a month, six months or a year, whichever was bought). Returns false for charges that are not ours or do not add up.
 */
export async function applyCharge(data: PaystackChargeData): Promise<boolean> {
  if (data.status !== "success" || data.currency !== "NGN") return false;

  const metadata = readMetadata(data);
  const paidAt = data.paid_at ?? new Date().toISOString();
  const customerCode = data.customer?.customer_code ?? null;
  // A first payment says what was bought in its metadata; a renewal is told apart by its Paystack plan.
  const provider = await planFromProvider(data.plan?.plan_code);
  const planCode = (metadata.plan_code ?? null) || provider?.planCode || null;
  if (!planCode) return false;
  const interval = metadata.interval ? parseInterval(metadata.interval) : (provider?.interval ?? "monthly");

  let businessId = uuid.safeParse(metadata.business_id).data ?? null;
  if (!businessId && customerCode) {
    const rows = await queryPublic<{ id: string | null }>(`select app.find_business_for_renewal($1, $2, $3) as id`, [customerCode, planCode, paidAt]);
    businessId = rows[0]?.id ?? null;
  }
  if (!businessId) return false;

  // Never trust the amount from a request: it must cover the plan's price.
  const plan = await getPlan(planCode);
  if (data.amount < toKobo(priceFor(plan, interval))) return false;

  // Only a first payment (made through our checkout) carries the business, so only then look for the new subscription.
  const subscription = metadata.business_id ? await findSubscription(data) : null;

  const rows = await queryPublic<{ result: { applied: boolean; replaced: { code: string; token: string | null } | null } }>(
    `select app.record_payment_success($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10) as result`,
    [
      businessId,
      planCode,
      data.reference,
      data.amount / 100,
      paidAt,
      String(data.id),
      customerCode,
      subscription?.subscription_code ?? null,
      JSON.stringify(data),
      interval,
    ],
  );

  if (subscription?.subscription_code && subscription.email_token) {
    await queryPublic(
      `update subscriptions set provider_email_token = $2 where business_id = $1 and provider_subscription_code = $3`,
      [businessId, subscription.email_token, subscription.subscription_code],
    );
  }

  // Switching plans starts a new Paystack subscription; stop the old one so the customer is not billed twice.
  const replaced = rows[0].result.replaced;
  if (replaced?.code && replaced.token) {
    await paystack("/subscription/disable", { method: "POST", body: { code: replaced.code, token: replaced.token } }).catch(() => undefined);
  }
  return true;
}

/** Asks Paystack whether a checkout was paid and applies it. Used when the customer comes back. */
export async function verifyCheckout(businessId: string, reference: string): Promise<boolean> {
  const known = await queryPublic<{ status: string }>(
    `select status::text from subscription_payments where business_id = $1 and reference = $2`,
    [businessId, reference],
  );
  if (!known[0]) throw new AppError("We could not find that payment.");
  if (known[0].status === "success") return true;

  const data = await paystack<PaystackChargeData>(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (data.status !== "success") {
    if (data.status === "failed" || data.status === "abandoned") {
      await queryPublic(`update subscription_payments set status = $2::provider_payment_status, updated_at = now() where reference = $1`, [reference, data.status]);
    }
    return false;
  }
  return applyCharge(data);
}

/** Stops the automatic charge. The business keeps what it has paid for until the period ends. */
export async function cancelProviderSubscription(businessId: string): Promise<void> {
  const rows = await queryPublic<{ code: string | null; token: string | null }>(
    `select provider_subscription_code as code, provider_email_token as token from subscriptions where business_id = $1`,
    [businessId],
  );
  const { code, token } = rows[0] ?? {};
  if (!code) throw new AppError("There is no active subscription to cancel.");

  if (token) {
    await paystack("/subscription/disable", { method: "POST", body: { code, token } });
  } else {
    // Without the token Paystack cannot be told; fetch it, then stop the plan.
    const details = await paystack<PaystackSubscriptionData>(`/subscription/${encodeURIComponent(code)}`);
    if (!details.email_token) throw new AppError("We could not cancel this subscription. Please contact support.");
    await paystack("/subscription/disable", { method: "POST", body: { code, token: details.email_token } });
  }
  await queryPublic(`select app.record_subscription_event($1, 'ended', $2, null, null)`, [businessId, code]);
}

async function businessBySubscription(data: PaystackSubscriptionData): Promise<{ id: string; code: string | null } | null> {
  const code = data.subscription_code ?? data.subscription?.subscription_code ?? null;
  if (code) {
    const rows = await queryPublic<{ id: string }>(`select business_id as id from subscriptions where provider_subscription_code = $1`, [code]);
    if (rows[0]) return { id: rows[0].id, code };
  }
  const customerCode = data.customer?.customer_code;
  if (customerCode) {
    const planCode = (await planFromProvider(data.plan?.plan_code))?.planCode ?? null;
    const rows = await queryPublic<{ id: string | null }>(`select app.find_business_for_renewal($1, $2, now()) as id`, [customerCode, planCode]);
    if (rows[0]?.id) return { id: rows[0].id, code };
  }
  return null;
}

/** Handles one verified Paystack webhook event. Events we do not use are ignored. */
export async function handlePaystackEvent(event: PaystackEvent): Promise<void> {
  switch (event.event) {
    case "charge.success":
      await applyCharge(event.data);
      return;

    case "subscription.create": {
      const found = await businessBySubscription(event.data);
      if (!found) return;
      await queryPublic(`select app.record_subscription_event($1, 'created', $2, $3, $4)`, [
        found.id,
        event.data.subscription_code ?? null,
        event.data.email_token ?? null,
        event.data.customer?.customer_code ?? null,
      ]);
      return;
    }

    case "invoice.payment_failed": {
      const found = await businessBySubscription(event.data);
      if (!found) return;
      await queryPublic(`select app.record_subscription_event($1, 'payment_failed', $2, null, null)`, [found.id, found.code]);
      return;
    }

    case "subscription.disable":
    case "subscription.not_renew": {
      const found = await businessBySubscription(event.data);
      if (!found?.code) return;
      await queryPublic(`select app.record_subscription_event($1, 'ended', $2, null, null)`, [found.id, found.code]);
      return;
    }

    default:
      return;
  }
}
