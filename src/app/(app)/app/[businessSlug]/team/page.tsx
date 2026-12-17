import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Team from "@/components/team";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getTeam } from "@/features/team/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} team` : "Team",
    description: "Invite staff and manage who can use the business.",
    path: `/app/${businessSlug}/team`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Only the owner decides who has access.
  if (business.role !== "owner") redirect(`/app/${business.slug}/dashboard`);

  const team = await getTeam(business.id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} team`,
          description: "Invite staff and manage who can use the business.",
          url: `${SITE_URL}/app/${business.slug}/team`,
        }}
      />
      <Team business={business} team={team} />
    </>
  );
}
