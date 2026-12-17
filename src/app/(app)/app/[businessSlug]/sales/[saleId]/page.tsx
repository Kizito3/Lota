import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Receipt from "@/components/sales/Receipt";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getSale } from "@/features/sales/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; saleId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, saleId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const sale = business && business.role !== "inventory_manager" ? await getSale(business.id, saleId) : null;

  return buildMetadata({
    title: sale ? `Receipt ${sale.saleNumber}` : "Receipt",
    description: "Sale receipt.",
    path: `/app/${businessSlug}/sales/${saleId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, saleId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);

  const sale = await getSale(business.id, saleId);
  if (!sale) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Order",
          orderNumber: sale.saleNumber,
          orderDate: sale.createdAt,
          seller: { "@type": "Organization", name: business.name },
          url: `${SITE_URL}/app/${business.slug}/sales/${sale.id}`,
        }}
      />
      <Receipt business={business} sale={sale} />
    </>
  );
}
