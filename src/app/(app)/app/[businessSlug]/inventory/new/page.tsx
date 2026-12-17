import type { Metadata } from "next";
import { redirect } from "next/navigation";
import NewProduct from "@/components/inventory/NewProduct";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getProductCategories } from "@/features/products/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;

  return buildMetadata({
    title: "Add a product",
    description: "Add a product to your inventory.",
    path: `/app/${businessSlug}/inventory/new`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Cashiers can see products but not change them; the database enforces this too.
  if (business.role === "cashier") redirect(`/app/${business.slug}/inventory`);

  const categories = await getProductCategories(business.id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Add a product",
          description: "Add a product to your inventory.",
          url: `${SITE_URL}/app/${business.slug}/inventory/new`,
        }}
      />
      <NewProduct business={business} categories={categories} />
    </>
  );
}
