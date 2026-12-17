import Link from "next/link";
import { Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/library/utils";

interface Props {
  /** What the upgrade unlocks, e.g. "Expense tracking". */
  feature: string;
  planName: string | null;
}

/** Shown in place of a screen the business's plan does not include. */
const UpgradeNotice = ({ feature, planName }: Props) => {
  return (
    <div className="mx-auto grid max-w-lg justify-items-center gap-4 rounded-2xl border border-dashed p-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground">
        <Lock className="size-5" aria-hidden="true" />
      </span>
      <h1 className="font-display text-3xl tracking-tight">{feature} is on the Growth plan</h1>
      <p className="text-muted-foreground">
        {planName ? `You are on the ${planName} plan. ` : ""}Upgrade to Growth or Business to use {feature.toLowerCase()}. Everything
        you have already recorded stays safe.
      </p>
      <Link href="/pricing" className={cn(buttonVariants(), "h-11 rounded-full px-6")}>
        See plans
      </Link>
    </div>
  );
};

export default UpgradeNotice;
