import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Inventory from "@/components/inventory";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getInventorySummary, getProductCategories, getProducts } from "@/features/products/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; category?: string; stock?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} inventory` : "Inventory",
    description: "Products and stock levels.",
    path: `/app/${businessSlug}/inventory`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", category = "", stock = "", page } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");

  const stockFilter: StockFilter | undefined = stock === "low" || stock === "out" ? stock : undefined;
  const [data, summary, categories] = await Promise.all([
    getProducts({ businessId: business.id, q, categoryId: category, stock: stockFilter, page: Number(page ?? 1) }),
    getInventorySummary(business.id),
    getProductCategories(business.id),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `${business.name} inventory`,
          description: "Products and stock levels.",
          url: `${SITE_URL}/app/${business.slug}/inventory`,
        }}
      />
      <Inventory
        business={business}
        data={data}
        summary={summary}
        categories={categories}
        filters={{ q, categoryId: category, stock: stockFilter ?? "" }}
      />
    </>
  );
}
