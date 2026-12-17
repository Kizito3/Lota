import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PurchaseDetails from "@/components/purchases/Detail";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getPurchase } from "@/features/purchases/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; purchaseId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, purchaseId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const purchase = business && business.role !== "cashier" ? await getPurchase(business.id, purchaseId) : null;

  return buildMetadata({
    title: purchase ? `Order ${purchase.poNumber}` : "Order",
    description: "Purchase order details.",
    path: `/app/${businessSlug}/purchases/${purchaseId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, purchaseId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "cashier") redirect(`/app/${business.slug}/dashboard`);

  const purchase = await getPurchase(business.id, purchaseId);
  if (!purchase) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Order",
          orderNumber: purchase.poNumber,
          orderDate: purchase.orderDate,
          customer: { "@type": "Organization", name: business.name },
          seller: { "@type": "Organization", name: purchase.supplierName },
          url: `${SITE_URL}/app/${business.slug}/purchases/${purchase.id}`,
        }}
      />
      <PurchaseDetails business={business} purchase={purchase} />
    </>
  );
}
