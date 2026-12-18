/** How often a plan is paid for. The names are Paystack's, so they map straight onto its plans. */
export const BILLING_INTERVALS = ["monthly", "biannually", "annually"] as const;

interface IntervalInfo {
  /** Short label for the switcher. */
  label: string;
  /** Shown after the price: "₦35,000 / year". */
  per: string;
  /** What the buyer gets, in a sentence. */
  period: string;
  months: number;
}

export const INTERVAL_INFO: Record<BillingInterval, IntervalInfo> = {
  monthly: { label: "Monthly", per: "month", period: "one month", months: 1 },
  biannually: { label: "6 months", per: "6 months", period: "six months", months: 6 },
  annually: { label: "Yearly", per: "year", period: "one year", months: 12 },
};

type Priced = Pick<Plan, "priceMonthly" | "priceBiannual" | "priceAnnual">;

/** An unknown or missing value falls back to monthly, so a bad link never breaks the page. */
export function parseInterval(value: string | null | undefined): BillingInterval {
  return BILLING_INTERVALS.find((interval) => interval === value) ?? "monthly";
}

/** The price of a plan for one payment at this interval, as a decimal string. */
export function priceFor(plan: Priced, interval: BillingInterval): string {
  if (interval === "annually") return plan.priceAnnual;
  if (interval === "biannually") return plan.priceBiannual;
  return plan.priceMonthly;
}

/** What paying at this interval saves compared with paying month by month, in naira. */
export function savingsFor(plan: Priced, interval: BillingInterval): number {
  return Math.max(0, Number(plan.priceMonthly) * INTERVAL_INFO[interval].months - Number(priceFor(plan, interval)));
}
