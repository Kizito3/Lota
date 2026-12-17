import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InvoiceActions from "@/components/invoices/InvoiceActions";
import InvoiceDocument from "@/components/invoices/InvoiceDocument";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getSharedInvoice } from "@/features/invoices/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const invoice = await getSharedInvoice(token);

  return buildMetadata({
    title: invoice ? `Invoice ${invoice.invoiceNumber} from ${invoice.business.name}` : "Invoice",
    description: invoice ? `Invoice ${invoice.invoiceNumber} from ${invoice.business.name}, due ${invoice.dueDate}.` : "View an invoice.",
    path: `/invoice/${token}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { token } = await params;
  const invoice = await getSharedInvoice(token);
  if (!invoice) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Invoice",
          confirmationNumber: invoice.invoiceNumber,
          provider: { "@type": "Organization", name: invoice.business.name },
          customer: { "@type": "Person", name: invoice.customer.name },
          paymentDueDate: invoice.dueDate,
          totalPaymentDue: { "@type": "MonetaryAmount", currency: invoice.currency, value: invoice.total },
          url: `${SITE_URL}/invoice/${token}`,
        }}
      />
      <main className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <InvoiceActions invoice={invoice} shareUrl={`${SITE_URL}/invoice/${token}`} showWhatsApp={false} />
        <InvoiceDocument invoice={invoice} />
      </main>
    </>
  );
}
