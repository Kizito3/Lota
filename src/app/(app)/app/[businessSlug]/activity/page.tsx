import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Activity from "@/components/audit";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getAuditLog, getAuditPeople } from "@/features/audit/api";
import { AUDIT_AREAS } from "@/features/audit/labels";
import { getBusinessBySlug } from "@/features/businesses/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ area?: string; actor?: string; from?: string; to?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} activity log` : "Activity log",
    description: "Who did what in the business, and when.",
    path: `/app/${businessSlug}/activity`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { area = "", actor = "", from = "", to = "", page } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role !== "owner" && business.role !== "manager") redirect(`/app/${business.slug}/dashboard`);

  const activeArea = AUDIT_AREAS.find((item) => item.value === area)?.value;
  const [data, people] = await Promise.all([
    getAuditLog({ businessId: business.id, area: activeArea, actorId: actor, from, to, page: Number(page ?? 1) }),
    getAuditPeople(business.id),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} activity log`,
          description: "Who did what in the business, and when.",
          url: `${SITE_URL}/app/${business.slug}/activity`,
        }}
      />
      <Activity business={business} data={data} people={people} filters={{ area: activeArea ?? "", actor, from, to }} />
    </>
  );
}
