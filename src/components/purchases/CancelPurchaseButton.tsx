"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCancelPurchase } from "@/features/purchases/mutations";

interface Props {
  businessId: string;
  purchaseId: string;
  poNumber: string;
}

/** Cancels an order nothing has arrived for, after a second click. */
const CancelPurchaseButton = ({ businessId, purchaseId, poNumber }: Props) => {
  const router = useRouter();
  const cancel = useCancelPurchase();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="outline" className="h-11 rounded-full px-5 text-destructive" onClick={() => setConfirming(true)}>
        <Undo2 aria-hidden="true" />
        Cancel this order
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Cancel ${poNumber}`}>
      <span className="text-sm">Cancel {poNumber}?</span>
      <Button
        type="button"
        variant="destructive"
        className="h-11 rounded-full"
        disabled={cancel.isPending}
        onClick={() =>
          cancel.mutate({ businessId, purchaseId }, { onSuccess: () => router.refresh(), onError: () => setConfirming(false) })
        }
      >
        {cancel.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Yes, cancel it
      </Button>
      <Button type="button" variant="ghost" className="h-11 rounded-full" onClick={() => setConfirming(false)}>
        Keep it
      </Button>
    </div>
  );
};

export default CancelPurchaseButton;
