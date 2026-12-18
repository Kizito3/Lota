import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Billing from "@/components/billing";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBillingOverview } from "@/features/billing/api";
import { getBusinessBySlug } from "@/features/businesses/api";
import { parseInterval } from "@/library/billing-intervals";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ reference?: string; interval?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} billing` : "Billing",
    description: "Choose a plan and see your subscription payments.",
    path: `/app/${businessSlug}/billing`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { reference, interval } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Only the owner pays for the business.
  if (business.role !== "owner") redirect(`/app/${business.slug}/dashboard`);

  const overview = await getBillingOverview(business.id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} billing`,
          description: "Choose a plan and see your subscription payments.",
          url: `${SITE_URL}/app/${business.slug}/billing`,
        }}
      />
      <Billing business={business} overview={overview} interval={parseInterval(interval)} reference={reference} />
    </>
  );
}
