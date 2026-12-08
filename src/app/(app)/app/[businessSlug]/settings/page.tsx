import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Settings from "@/components/settings";
import JsonLd from "@/components/ui/JsonLD";
import { getBusinessBySlug } from "@/features/businesses/api";
import { buildMetadata } from "@/library/seo";
import { SITE_URL } from "@/constants";

type Props = {
  params: Promise<{ businessSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} settings` : "Business settings",
    description: "Business profile and stock settings.",
    path: `/app/${businessSlug}/settings`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Settings are owner-only; the API enforces this too.
  if (business.role !== "owner") redirect(`/app/${business.slug}/dashboard`);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} settings`,
          description: "Business profile and stock settings.",
          url: `${SITE_URL}/app/${business.slug}/settings`,
        }}
      />
      <Settings business={business} />
    </>
  );
}
