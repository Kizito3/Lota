"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useVerifyCheckout } from "@/features/billing/mutations";
import { showError, showSuccess } from "@/library/toast";

interface Props {
  businessId: string;
  reference: string;
}

/** Shown when the owner comes back from Paystack: confirms the payment, then reloads the page. */
const PaymentReturn = ({ businessId, reference }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const verify = useVerifyCheckout();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    verify.mutate(
      { businessId, reference },
      {
        onSuccess: ({ paid }) => {
          if (paid) showSuccess("Payment received. Your plan is active.");
          else showError("We have not received that payment. If you were charged, it will show here shortly.");
        },
        onSettled: () => {
          router.replace(pathname);
          router.refresh();
        },
      },
    );
  }, [businessId, reference, pathname, router, verify]);

  return (
    <p role="status" className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      Confirming your payment…
    </p>
  );
};

export default PaymentReturn;
