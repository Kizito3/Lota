import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Dashboard from "@/components/dashboard";
import JsonLd from "@/components/ui/JsonLD";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getDashboardInsights, getDashboardSummary } from "@/features/dashboard/api";
import { buildMetadata } from "@/library/seo";
import { SITE_URL } from "@/constants";

type Props = {
  params: Promise<{ businessSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} dashboard` : "Dashboard",
    description: business
      ? `Sales, stock and customer figures for ${business.name}.`
      : "Your NaijaBiz business dashboard.",
    path: `/app/${businessSlug}/dashboard`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");

  const [summary, insights] = await Promise.all([getDashboardSummary(business.id), getDashboardInsights(business.id)]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} dashboard`,
          description: `Sales, stock and customer figures for ${business.name}.`,
          url: `${SITE_URL}/app/${business.slug}/dashboard`,
        }}
      />
      <Dashboard business={business} summary={summary} insights={insights} />
    </>
  );
}
