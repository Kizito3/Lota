import { CalendarCheck, CreditCard, Repeat } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import FinalCta from "@/components/ui/FinalCta";
import PlanCards from "./PlanCards";

interface Props {
  plans: Plan[];
}

const PROMISES = [
  {
    icon: CalendarCheck,
    title: "14 days free",
    body: "Try the Growth plan with nothing to pay while you set up and start selling.",
  },
  {
    icon: CreditCard,
    title: "No card to start",
    body: "Create your account and add your business without entering any payment details.",
  },
  {
    icon: Repeat,
    title: "Change or cancel any time",
    body: "Move to a bigger or smaller plan as your business changes. There are no long contracts.",
  },
];

/** The pricing page: heading, one card per plan, what every plan includes, and a closing call to action. */
const PricingPage = ({ plans }: Props) => {
  return (
    <>
      <section aria-labelledby="pricing-heading" className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-primary">Pricing</p>
          <h1 id="pricing-heading" className="mt-3 font-display text-5xl leading-[1.02] sm:text-6xl">
            Simple prices, <span className="text-primary">in naira</span>
          </h1>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            Every plan starts with a 14-day free trial. Pay monthly, every 6 months or yearly, and change plan whenever your business
            changes.
          </p>
        </Reveal>
        <PlanCards plans={plans} />
      </section>

      <section aria-labelledby="promises-heading" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <h2 id="promises-heading" className="sr-only">
          Included with every plan
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {PROMISES.map(({ icon: Icon, title, body }, index) => (
            <Reveal key={title} as="li" delay={index * 0.1} className="rounded-3xl border bg-card p-6 sm:p-7">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-2xl leading-tight">{title}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{body}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <FinalCta />
    </>
  );
};

export default PricingPage;
