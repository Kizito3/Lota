"use client";

import { Link2, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { toWhatsAppNumber } from "@/library/phone";
import { showError, showSuccess } from "@/library/toast";

interface Props {
  invoice: InvoiceDetail;
  /** The invoice's public link, opened by the customer without signing in. */
  shareUrl: string;
  /** The customer opening their own link does not need to message themselves. */
  showWhatsApp?: boolean;
}

/** Print the invoice, copy its link, or send it to the customer on WhatsApp. */
const InvoiceActions = ({ invoice, shareUrl, showWhatsApp = true }: Props) => {
  const message = [
    `Hello ${invoice.customer.name.split(" ")[0]},`,
    "",
    `Here is invoice ${invoice.invoiceNumber} from ${invoice.business.name} for ${formatMoney(invoice.total, invoice.currency)}, due ${formatDate(invoice.dueDate)}.`,
    "",
    `View and print it here: ${shareUrl}`,
    "",
    "Thank you for your business!",
  ].join("\n");
  const number = invoice.customer.phone ? toWhatsAppNumber(invoice.customer.phone) : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showSuccess("Link copied");
    } catch {
      showError("Could not copy the link. Copy it from the address of the shared page instead.");
    }
  };

  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <Button type="button" className="h-11 rounded-full px-5" onClick={() => window.print()}>
        <Printer aria-hidden="true" />
        Print or save as PDF
      </Button>
      {invoice.status !== "void" && showWhatsApp ? (
        <>
          <a
            href={`https://wa.me/${number ?? ""}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-secondary"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            Send on WhatsApp
          </a>
          <Button type="button" variant="outline" className="h-11 rounded-full px-5" onClick={copy}>
            <Link2 aria-hidden="true" />
            Copy link
          </Button>
        </>
      ) : null}
    </div>
  );
};

export default InvoiceActions;
