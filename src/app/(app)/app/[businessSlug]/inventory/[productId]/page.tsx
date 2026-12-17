import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import EditProduct from "@/components/inventory/EditProduct";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getProduct, getProductCategories, getStockMovements } from "@/features/products/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; productId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, productId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const product = business ? await getProduct(business.id, productId) : null;

  return buildMetadata({
    title: product ? product.name : "Product",
    description: "Edit a product and its stock.",
    path: `/app/${businessSlug}/inventory/${productId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, productId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "cashier") redirect(`/app/${business.slug}/inventory`);

  const product = await getProduct(business.id, productId);
  if (!product) notFound();

  const [categories, movements] = await Promise.all([
    getProductCategories(business.id),
    getStockMovements(business.id, product.id),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: product.name,
          description: "Edit a product and its stock.",
          url: `${SITE_URL}/app/${business.slug}/inventory/${product.id}`,
        }}
      />
      <EditProduct business={business} product={product} categories={categories} movements={movements} />
    </>
  );
}
