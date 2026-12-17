import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SuppliersList from "@/components/suppliers";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getSuppliers, getSuppliersSummary } from "@/features/suppliers/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; owing?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} suppliers` : "Suppliers",
    description: "Your suppliers and what you owe them.",
    path: `/app/${businessSlug}/suppliers`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", owing, page } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "cashier") redirect(`/app/${business.slug}/dashboard`);

  const jsonLd = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${business.name} suppliers`,
        description: "Your suppliers and what you owe them.",
        url: `${SITE_URL}/app/${business.slug}/suppliers`,
      }}
    />
  );

  if (!business.plan?.features.includes("suppliers")) {
    return (
      <>
        {jsonLd}
        <UpgradeNotice feature="Suppliers and purchases" planName={business.plan?.name ?? null} />
      </>
    );
  }

  const owingOnly = owing === "1";
  const [data, summary] = await Promise.all([
    getSuppliers({ businessId: business.id, q, owing: owingOnly, page: Number(page ?? 1) }),
    getSuppliersSummary(business.id),
  ]);

  return (
    <>
      {jsonLd}
      <SuppliersList business={business} data={data} summary={summary} filters={{ q, owing: owingOnly }} />
    </>
  );
}
