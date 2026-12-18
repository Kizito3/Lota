"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStartCheckout } from "@/features/billing/mutations";

interface Props {
  businessId: string;
  planCode: string;
  interval: BillingInterval;
  planName: string;
  /** "Subscribe", "Switch to this plan" or "Renew". */
  label: string;
  highlighted?: boolean;
}

/** Sends the owner to Paystack to pay for a plan. */
const ChoosePlanButton = ({ businessId, planCode, interval, planName, label, highlighted = false }: Props) => {
  const checkout = useStartCheckout();
  // The page stays "pending" after success because the browser is leaving for Paystack.
  const busy = checkout.isPending || checkout.isSuccess;

  return (
    <Button
      type="button"
      variant={highlighted ? "default" : "outline"}
      className="h-11 w-full rounded-full"
      disabled={busy}
      aria-label={`${label}: ${planName}`}
      onClick={() => checkout.mutate({ businessId, planCode, interval })}
    >
      {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {label}
    </Button>
  );
};

export default ChoosePlanButton;
