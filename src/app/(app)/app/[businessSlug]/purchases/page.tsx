import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Purchases from "@/components/purchases";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getPurchases, getPurchasesSummary } from "@/features/purchases/api";
import { getSuppliersSummary } from "@/features/suppliers/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string; new?: string }>;
};

const STATUSES: PurchaseStatus[] = ["ordered", "partially_received", "received", "cancelled"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} purchases` : "Purchases",
    description: "Stock orders and deliveries.",
    path: `/app/${businessSlug}/purchases`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", status = "", page, new: openNew } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "cashier") redirect(`/app/${business.slug}/dashboard`);

  const jsonLd = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${business.name} purchases`,
        description: "Stock orders and deliveries.",
        url: `${SITE_URL}/app/${business.slug}/purchases`,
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

  const statusFilter = STATUSES.find((item) => item === status);
  const [data, summary, suppliers] = await Promise.all([
    getPurchases({ businessId: business.id, q, status: statusFilter, page: Number(page ?? 1) }),
    getPurchasesSummary(business.id),
    getSuppliersSummary(business.id),
  ]);

  return (
    <>
      {jsonLd}
      <Purchases
        business={business}
        data={data}
        summary={summary}
        owedToSuppliers={suppliers.totalOwed}
        filters={{ q, status: statusFilter ?? "" }}
        openNew={openNew === "1"}
      />
    </>
  );
}
