import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import { daysUntil, formatDate } from "@/library/date";
import { cn } from "@/library/utils";

interface Props {
  business: Pick<Business, "slug" | "role" | "plan">;
}

const TRIAL_WARNING_DAYS = 5;

/** A strip above every page when the trial is ending, a payment failed or the business is read-only. */
const PlanBanner = ({ business }: Props) => {
  const plan = business.plan;
  if (!plan) return null;

  let message: string | null = null;
  let urgent = false;

  if (!plan.writable) {
    urgent = true;
    message = "Your free trial or subscription has ended. You can still view everything, but you cannot add records.";
  } else if (plan.status === "past_due") {
    urgent = true;
    message = "Your last payment did not go through. Update your card or pay again to keep full access.";
  } else if (plan.status === "trialing" && plan.trialEndsAt && daysUntil(plan.trialEndsAt) <= TRIAL_WARNING_DAYS) {
    const days = daysUntil(plan.trialEndsAt);
    message = `Your free trial ends ${days <= 1 ? "today or tomorrow" : `in ${days} days`} (${formatDate(plan.trialEndsAt)}). Choose a plan to keep adding records.`;
  } else if (plan.cancelAtPeriodEnd && plan.currentPeriodEnd) {
    message = `Your subscription is cancelled. You have full access until ${formatDate(plan.currentPeriodEnd)}.`;
  }

  if (!message) return null;
  const Icon = urgent ? AlertTriangle : Clock;
  const isOwner = business.role === "owner";

  return (
    <div
      role={urgent ? "alert" : "status"}
      className={cn(
        "mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-sm print:hidden",
        urgent ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-warning/30 bg-warning/10 text-warning",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 font-medium">{message}</p>
      {isOwner ? (
        <Link href={`/app/${business.slug}/billing`} className="font-semibold underline underline-offset-4">
          Go to billing
        </Link>
      ) : (
        <span className="text-xs">Ask the business owner to renew.</span>
      )}
    </div>
  );
};

export default PlanBanner;
