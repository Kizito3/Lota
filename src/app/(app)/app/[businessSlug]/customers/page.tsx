import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CustomersList from "@/components/customers";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getCustomers, getCustomersSummary } from "@/features/customers/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; owing?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} customers` : "Customers",
    description: "Your customers and what they owe.",
    path: `/app/${businessSlug}/customers`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", owing, page } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);

  const owingOnly = owing === "1";
  const [data, summary] = await Promise.all([
    getCustomers({ businessId: business.id, q, owing: owingOnly, page: Number(page ?? 1) }),
    getCustomersSummary(business.id),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} customers`,
          description: "Your customers and what they owe.",
          url: `${SITE_URL}/app/${business.slug}/customers`,
        }}
      />
      <CustomersList business={business} data={data} summary={summary} filters={{ q, owing: owingOnly }} />
    </>
  );
}
