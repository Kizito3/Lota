import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import InvoiceDetails from "@/components/invoices/Detail";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getInvoice } from "@/features/invoices/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; invoiceId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, invoiceId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const allowed = business && business.role !== "inventory_manager" && business.plan?.features.includes("invoices");
  const invoice = allowed ? await getInvoice(business.id, invoiceId) : null;

  return buildMetadata({
    title: invoice ? `Invoice ${invoice.invoiceNumber}` : "Invoice",
    description: "Invoice details and payments.",
    path: `/app/${businessSlug}/invoices/${invoiceId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, invoiceId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);
  if (!business.plan?.features.includes("invoices")) {
    return <UpgradeNotice feature="Invoices" planName={business.plan?.name ?? null} />;
  }

  const invoice = await getInvoice(business.id, invoiceId);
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
          url: `${SITE_URL}/app/${business.slug}/invoices/${invoice.id}`,
        }}
      />
      <InvoiceDetails business={business} invoice={invoice} />
    </>
  );
}
