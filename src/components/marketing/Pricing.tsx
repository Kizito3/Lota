import Link from "next/link";
import { Check } from "lucide-react";
import { PLAN_FEATURE_LABELS } from "@/constants";
import Reveal from "@/components/ui/Reveal";
import { formatCount, formatMoney } from "@/library/money";
import SectionHeading from "./SectionHeading";

/** The plan new businesses trial, shown as the recommended choice. */
const RECOMMENDED_PLAN = "growth";

interface Props {
  plans: Plan[];
}

const limitLines = (plan: Plan) => [
  plan.maxProducts === null ? "Unlimited products" : `Up to ${formatCount(plan.maxProducts)} products`,
  plan.maxBranches === null
    ? "Unlimited branches"
    : `${formatCount(plan.maxBranches)} ${plan.maxBranches === 1 ? "branch" : "branches"}`,
  `${formatCount(plan.maxStaff)} staff ${plan.maxStaff === 1 ? "account" : "accounts"}`,
];

const Pricing = ({ plans }: Props) => {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <SectionHeading
        id="pricing-heading"
        eyebrow="Pricing"
        title={
          <>
            Simple prices, <em className="italic text-primary">in naira</em>
          </>
        }
        description="Every plan starts with a 14-day free trial. Pay monthly and change plan whenever your business changes."
      />

      {plans.length === 0 ? (
        <p className="mt-14 text-center text-muted-foreground">
          Plans are being updated. Please check back shortly.
        </p>
      ) : (
        <ul className="mt-14 grid gap-4 lg:grid-cols-3">
          {plans.map((plan, index) => {
            const previous = index > 0 ? plans[index - 1] : null;
            const features = previous
              ? plan.features.filter((feature) => !previous.features.includes(feature))
              : plan.features;
            const recommended = plan.code === RECOMMENDED_PLAN;

            return (
              <Reveal
                key={plan.code}
                as="li"
                delay={index * 0.12}
                y={36}
                className={`relative flex flex-col rounded-[2rem] p-7 sm:p-8 ${
                  recommended
                    ? "grain bg-grain-emerald text-primary-foreground"
                    : "border bg-card"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-3xl">{plan.name}</h3>
                  {recommended ? (
                    <span className="rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium">
                      Most popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-6 flex items-baseline gap-1 whitespace-nowrap">
                  <span className="font-display text-4xl sm:text-5xl lg:text-4xl">
                    {formatMoney(plan.priceMonthly, "NGN", 0)}
                  </span>
                  <span className={recommended ? "text-sm text-primary-foreground/75" : "text-sm text-muted-foreground"}>
                    / month
                  </span>
                </p>

                <ul
                  className={`mt-6 grid gap-1 border-y py-5 text-sm ${
                    recommended ? "border-primary-foreground/20" : ""
                  }`}
                >
                  {limitLines(plan).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>

                <p className={`mt-5 text-sm ${recommended ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
                  {previous ? `Everything in ${previous.name}, plus:` : "Includes:"}
                </p>
                <ul className="mb-8 mt-3 grid flex-1 content-start gap-2.5 text-sm">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 size-4 shrink-0 ${recommended ? "text-gold" : "text-primary"}`}
                        aria-hidden="true"
                      />
                      {PLAN_FEATURE_LABELS[feature]}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/register"
                  className={`mt-auto inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-medium transition-colors ${
                    recommended
                      ? "bg-primary-foreground text-primary hover:bg-primary-foreground/90"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  }`}
                >
                  Start free trial
                  <span className="sr-only"> on the {plan.name} plan</span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default Pricing;
