"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCancelSubscription } from "@/features/billing/mutations";

interface Props {
  businessId: string;
  accessUntil: string;
}

/** Stops the monthly charge, after asking once more. */
const CancelSubscriptionButton = ({ businessId, accessUntil }: Props) => {
  const router = useRouter();
  const cancel = useCancelSubscription();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" className="h-11 rounded-full px-5 text-destructive" onClick={() => setConfirming(true)}>
        Cancel subscription
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Cancel subscription">
      <span className="text-sm">You keep full access until {accessUntil}. Cancel the monthly charge?</span>
      <Button
        type="button"
        variant="destructive"
        className="h-11 rounded-full"
        disabled={cancel.isPending}
        onClick={() =>
          cancel.mutate(
            { businessId },
            {
              onSuccess: () => router.refresh(),
              onSettled: () => setConfirming(false),
            },
          )
        }
      >
        {cancel.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Yes, cancel
      </Button>
      <Button type="button" variant="ghost" className="h-11 rounded-full" onClick={() => setConfirming(false)}>
        Keep plan
      </Button>
    </div>
  );
};

export default CancelSubscriptionButton;
