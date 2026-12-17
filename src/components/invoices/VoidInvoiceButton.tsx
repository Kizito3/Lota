"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Undo2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVoidInvoice } from "@/features/invoices/mutations";

interface Props {
  businessId: string;
  invoiceId: string;
  invoiceNumber: string;
}

/** Cancels an invoice nothing has been paid on. Its number stays used, and its link shows it as cancelled. */
const VoidInvoiceButton = ({ businessId, invoiceId, invoiceNumber }: Props) => {
  const router = useRouter();
  const voidInvoice = useVoidInvoice();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  if (!open) {
    return (
      <Button type="button" variant="outline" className="h-11 rounded-full px-5 text-destructive" onClick={() => setOpen(true)}>
        <Undo2 aria-hidden="true" />
        Cancel this invoice
      </Button>
    );
  }

  return (
    <div className="grid gap-4 rounded-2xl border border-destructive/40 p-4 print:hidden" role="group" aria-label={`Cancel invoice ${invoiceNumber}`}>
      <p className="text-sm">
        {invoiceNumber} will be marked cancelled and can no longer be paid. Its number is not reused. To change an invoice, cancel it and
        make a new one.
      </p>
      <FormField id="void-invoice-reason" label="Why is it being cancelled?">
        <Input id="void-invoice-reason" value={reason} maxLength={200} className="h-11" onChange={(event) => setReason(event.target.value)} />
      </FormField>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="destructive"
          disabled={voidInvoice.isPending || !reason.trim()}
          onClick={() => voidInvoice.mutate({ businessId, invoiceId, reason }, { onSuccess: () => router.refresh() })}
        >
          {voidInvoice.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Cancel the invoice
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Keep it
        </Button>
      </div>
    </div>
  );
};

export default VoidInvoiceButton;
