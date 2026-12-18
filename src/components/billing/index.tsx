import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import IntervalSwitch from "@/components/ui/IntervalSwitch";
import { INTERVAL_INFO, priceFor, savingsFor } from "@/library/billing-intervals";
import { daysUntil, formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import CancelSubscriptionButton from "./CancelSubscriptionButton";
import ChoosePlanButton from "./ChoosePlanButton";
import PaymentReturn from "./PaymentReturn";

interface Props {
  business: Business;
  overview: BillingOverview;
  /** How often the plans on screen are priced. */
  interval: BillingInterval;
  /** Set when the owner has just come back from Paystack. */
  reference?: string;
}

const FEATURE_LABELS: Record<string, string> = {
  sales: "Sales and receipts",
  inventory: "Stock control",
  customers: "Customers",
  basic_reports: "Basic reports",
  expenses: "Expenses",
  suppliers: "Suppliers and purchases",
  invoices: "Invoices",
  advanced_reports: "Profit, stock and debt reports",
  customer_debts: "Customer debts",
  multi_branch: "Multiple branches",
  advanced_analytics: "Advanced analytics",
  employee_reports: "Staff reports",
  priority_support: "Priority support",
  ai_assistant: "Lota AI, which fills in records for you",
};

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment due",
  cancelled: "Cancelled",
  expired: "Expired",
};

const PAYMENT_LABELS: Record<SubscriptionPayment["status"], string> = {
  success: "Paid",
  pending: "Pending",
  failed: "Failed",
  abandoned: "Not completed",
};

const PAID_LABELS: Record<BillingInterval, string> = { monthly: "monthly", biannually: "every 6 months", annually: "yearly" };

function limit(value: number | null, singular: string, plural: string) {
  if (value === null) return `Unlimited ${plural}`;
  return `Up to ${value} ${value === 1 ? singular : plural}`;
}

/** Where the business stands, in one sentence. */
function standing(plan: BusinessPlan): string {
  if (!plan.writable) return "Your access has ended. Choose a plan below to add records again.";
  if (plan.status === "trialing" && plan.trialEndsAt) {
    const days = daysUntil(plan.trialEndsAt);
    return `Free trial: ${days} ${days === 1 ? "day" : "days"} left, ending ${formatDate(plan.trialEndsAt)}.`;
  }
  if (plan.cancelAtPeriodEnd && plan.currentPeriodEnd) return `Cancelled. Full access until ${formatDate(plan.currentPeriodEnd)}.`;
  if (plan.status === "past_due") return "Your last payment did not go through. Pay again below to keep access.";
  if (plan.currentPeriodEnd) return `Paid ${PAID_LABELS[plan.billingInterval]}. Renews on ${formatDate(plan.currentPeriodEnd)}.`;
  return "Active.";
}

const Billing = ({ business, overview, interval, reference }: Props) => {
  const plan = business.plan;
  const money = (value: string) => formatMoney(value, business.currency, 0);
  const paying = plan?.status === "active" && plan.writable && !plan.cancelAtPeriodEnd;

  return (
    <div className="grid max-w-5xl grid-cols-1 gap-6">
      <header className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Billing</h1>
        <p className="text-muted-foreground">Your plan, what it includes and your payments. Paid securely through Paystack.</p>
      </header>

      {reference ? <PaymentReturn businessId={business.id} reference={reference} /> : null}

      {plan ? (
        <section aria-labelledby="current-plan" className="grid gap-3 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="current-plan" className="text-lg font-semibold">
              {plan.name} plan
            </h2>
            <Badge variant={plan.writable ? "secondary" : "destructive"}>{plan.writable ? STATUS_LABELS[plan.status] : "Read-only"}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{standing(plan)}</p>
          {paying && plan.currentPeriodEnd ? <CancelSubscriptionButton businessId={business.id} accessUntil={formatDate(plan.currentPeriodEnd)} /> : null}
        </section>
      ) : null}

      <section aria-labelledby="plans" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="plans" className="text-lg font-semibold">
            Choose a plan
          </h2>
          <IntervalSwitch path={`/app/${business.slug}/billing`} current={interval} />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {overview.plans.map((option) => {
            const current = plan?.code === option.code && plan.billingInterval === interval && plan.writable && plan.status === "active" && !plan.cancelAtPeriodEnd;
            const popular = option.code === "growth";
            const saved = savingsFor(option, interval);
            return (
              <article key={option.code} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-5", popular && "border-primary ring-1 ring-primary")}>
                <div className="grid gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold">{option.name}</h3>
                    {popular ? <Badge>Most popular</Badge> : null}
                  </div>
                  <p>
                    <span className="text-3xl font-semibold tabular-nums">{money(priceFor(option, interval))}</span>
                    <span className="text-sm text-muted-foreground"> / {INTERVAL_INFO[interval].per}</span>
                  </p>
                  <p className="min-h-5 text-sm font-medium text-primary">{saved > 0 ? `You save ${money(String(saved))}` : null}</p>
                </div>
                <ul className="grid flex-1 content-start gap-2 text-sm">
                  {[
                    `${option.maxStaff} staff accounts`,
                    limit(option.maxProducts, "product", "products"),
                    limit(option.maxCustomers, "customer", "customers"),
                    limit(option.maxBranches, "branch", "branches"),
                    ...option.features.map((feature) => FEATURE_LABELS[feature] ?? feature),
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
                {current ? (
                  <p className="grid h-11 place-items-center rounded-full bg-accent text-sm font-medium text-accent-foreground">Your current plan</p>
                ) : (
                  <ChoosePlanButton
                    businessId={business.id}
                    planCode={option.code}
                    interval={interval}
                    planName={option.name}
                    label={plan?.status === "active" && plan.writable ? `Switch to ${option.name}` : `Subscribe to ${option.name}`}
                    highlighted={popular}
                  />
                )}
              </article>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Paid by card and renewed automatically every {INTERVAL_INFO[interval].period}. Cancel any time and keep access until the period you
          paid for ends. Switching plans or how often you pay starts the new one today.
        </p>
      </section>

      <section aria-labelledby="payments" className="overflow-hidden rounded-xl border bg-card">
        <h2 id="payments" className="p-4 text-lg font-semibold">
          Payments
        </h2>
        {overview.payments.length === 0 ? (
          <p className="border-t p-6 text-center text-sm text-muted-foreground">No payments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <caption className="sr-only">Subscription payments</caption>
              <thead>
                <tr className="bg-surface text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2 font-semibold">Date</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Plan</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Paid</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {overview.payments.map((payment) => (
                  <tr key={payment.id} className="border-t">
                    <td className="px-4 py-3">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                    <td className="px-4 py-3">{payment.planName}</td>
                    <td className="px-4 py-3">{INTERVAL_INFO[payment.billingInterval].label}</td>
                    <td className="px-4 py-3">{PAYMENT_LABELS[payment.status]}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{money(payment.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Billing;
