"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Undo2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVoidSale } from "@/features/sales/mutations";

interface Props {
  businessId: string;
  saleId: string;
  saleNumber: string;
}

/** Cancels the whole sale: the goods return to stock and any unpaid balance is removed. */
const VoidSaleButton = ({ businessId, saleId, saleNumber }: Props) => {
  const router = useRouter();
  const voidSale = useVoidSale();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  if (!open) {
    return (
      <Button type="button" variant="outline" className="h-11 rounded-full px-5 text-destructive" onClick={() => setOpen(true)}>
        <Undo2 aria-hidden="true" />
        Cancel this sale
      </Button>
    );
  }

  return (
    <div className="grid gap-4 rounded-2xl border border-destructive/40 p-4 print:hidden" role="group" aria-label={`Cancel sale ${saleNumber}`}>
      <p className="text-sm">
        This puts the items back in stock and removes anything the customer still owed for {saleNumber}. Money already
        paid is not returned by the app, so hand it back yourself.
      </p>
      <FormField id="void-reason" label="Why is it being cancelled?">
        <Input id="void-reason" value={reason} maxLength={200} className="h-11" onChange={(event) => setReason(event.target.value)} />
      </FormField>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="destructive"
          disabled={voidSale.isPending || !reason.trim()}
          onClick={() => voidSale.mutate({ businessId, saleId, reason }, { onSuccess: () => router.refresh() })}
        >
          {voidSale.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Cancel the sale
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Keep it
        </Button>
      </div>
    </div>
  );
};

export default VoidSaleButton;
