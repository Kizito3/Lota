import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Invoices from "@/components/invoices";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getInvoices, getInvoicesSummary } from "@/features/invoices/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; filter?: string; page?: string; new?: string }>;
};

const FILTERS: InvoiceFilter[] = ["open", "overdue", "paid", "void"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} invoices` : "Invoices",
    description: "Bill customers and track who has paid.",
    path: `/app/${businessSlug}/invoices`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", filter = "", page, new: openNew } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);

  const jsonLd = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${business.name} invoices`,
        description: "Bill customers and track who has paid.",
        url: `${SITE_URL}/app/${business.slug}/invoices`,
      }}
    />
  );

  if (!business.plan?.features.includes("invoices")) {
    return (
      <>
        {jsonLd}
        <UpgradeNotice feature="Invoices" planName={business.plan?.name ?? null} />
      </>
    );
  }

  const activeFilter = FILTERS.find((value) => value === filter);
  const [data, summary] = await Promise.all([
    getInvoices({ businessId: business.id, q, filter: activeFilter, page: Number(page ?? 1) }),
    getInvoicesSummary(business.id),
  ]);

  return (
    <>
      {jsonLd}
      <Invoices business={business} data={data} summary={summary} filters={{ q, filter: activeFilter ?? "" }} openNew={openNew === "1"} />
    </>
  );
}
