import Link from "next/link";
import { BILLING_INTERVALS, INTERVAL_INFO } from "@/library/billing-intervals";
import { cn } from "@/library/utils";

interface Props {
  /** The page the links point at; the choice is kept in the `interval` search param. */
  path: string;
  current: BillingInterval;
}

/** Chooses how often to pay. Plain links, so the page is rendered on the server for each choice. */
const IntervalSwitch = ({ path, current }: Props) => (
  <nav aria-label="Billing period" className="inline-flex w-fit rounded-full border bg-card p-1 text-sm">
    {BILLING_INTERVALS.map((interval) => {
      const active = interval === current;
      return (
        <Link
          key={interval}
          href={interval === "monthly" ? path : `${path}?interval=${interval}`}
          scroll={false}
          aria-current={active ? "true" : undefined}
          className={cn(
            "rounded-full px-4 py-1.5 font-medium transition-colors",
            active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {INTERVAL_INFO[interval].label}
        </Link>
      );
    })}
  </nav>
);

export default IntervalSwitch;
