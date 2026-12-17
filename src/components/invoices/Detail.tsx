import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SITE_URL } from "@/constants";
import InvoiceActions from "./InvoiceActions";
import InvoiceDocument from "./InvoiceDocument";
import RecordInvoicePaymentDialog from "./RecordInvoicePaymentDialog";
import VoidInvoiceButton from "./VoidInvoiceButton";

interface Props {
  business: Business;
  invoice: InvoiceDetail;
}

const InvoiceDetails = ({ business, invoice }: Props) => {
  const waiting = invoice.status === "unpaid" || invoice.status === "partially_paid";
  const canVoid = invoice.status === "unpaid" && (business.role === "owner" || business.role === "manager");

  return (
    <div className="grid max-w-4xl grid-cols-1 gap-6">
      <div className="grid gap-3 print:hidden">
        <Link
          href={`/app/${business.slug}/invoices`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Invoices
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{invoice.invoiceNumber}</h1>
          {waiting ? <RecordInvoicePaymentDialog businessId={business.id} invoice={invoice} /> : null}
        </div>
      </div>

      <InvoiceActions invoice={invoice} shareUrl={`${SITE_URL}/invoice/${invoice.shareToken}`} />
      <InvoiceDocument invoice={invoice} />
      {canVoid ? <VoidInvoiceButton businessId={business.id} invoiceId={invoice.id} invoiceNumber={invoice.invoiceNumber} /> : null}
    </div>
  );
};

export default InvoiceDetails;
