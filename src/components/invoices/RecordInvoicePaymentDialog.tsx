"use client";

import { useRouter } from "next/navigation";
import PaymentSheet from "@/components/ui/PaymentSheet";
import { useRecordInvoicePayment } from "@/features/invoices/mutations";
import { fromKobo, formatMoney, toKobo } from "@/library/money";

interface Props {
  businessId: string;
  invoice: Pick<InvoiceDetail, "id" | "invoiceNumber" | "total" | "amountPaid" | "currency">;
}

/** Records money received against an invoice. */
const RecordInvoicePaymentDialog = ({ businessId, invoice }: Props) => {
  const router = useRouter();
  const record = useRecordInvoicePayment();
  const due = fromKobo((toKobo(invoice.total) ?? BigInt(0)) - (toKobo(invoice.amountPaid) ?? BigInt(0)));

  return (
    <PaymentSheet
      title={`Payment for ${invoice.invoiceNumber}`}
      description={`${formatMoney(due, invoice.currency)} is still due on this invoice.`}
      triggerLabel="Record payment"
      owed={due}
      limitMessage={`Only ${formatMoney(due, invoice.currency)} is still due. Enter that or less.`}
      pending={record.isPending}
      onRecord={(entry, done) =>
        record.mutate(
          { businessId, invoiceId: invoice.id, ...entry },
          {
            onSuccess: () => {
              done();
              router.refresh();
            },
          },
        )
      }
    />
  );
};

export default RecordInvoicePaymentDialog;
