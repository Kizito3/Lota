import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SalesHistory from "@/components/sales";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getSales, getSalesSummary } from "@/features/sales/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; status?: string; from?: string; to?: string; page?: string; new?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} sales` : "Sales",
    description: "Sales history and today's takings.",
    path: `/app/${businessSlug}/sales`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", status = "", from = "", to = "", page, new: openNew } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Only sellers see sales. Inventory managers have no business here.
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);

  const statusFilter = status === "completed" || status === "voided" ? status : undefined;
  const [data, summary] = await Promise.all([
    getSales({ businessId: business.id, q, status: statusFilter, from, to, page: Number(page ?? 1) }),
    getSalesSummary(business.id),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} sales`,
          description: "Sales history and today's takings.",
          url: `${SITE_URL}/app/${business.slug}/sales`,
        }}
      />
      <SalesHistory business={business} data={data} summary={summary} filters={{ q, status: statusFilter ?? "", from, to }} openNew={openNew === "1"} />
    </>
  );
}
