import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Expenses from "@/components/expenses";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getExpenseCategories, getExpenses, getExpensesSummary } from "@/features/expenses/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ q?: string; category?: string; from?: string; to?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} expenses` : "Expenses",
    description: "Track what your business spends.",
    path: `/app/${businessSlug}/expenses`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { q = "", category = "", from = "", to = "", page } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Only owners and managers handle money going out.
  if (business.role !== "owner" && business.role !== "manager") redirect(`/app/${business.slug}/dashboard`);

  const jsonLd = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${business.name} expenses`,
        description: "Track what your business spends.",
        url: `${SITE_URL}/app/${business.slug}/expenses`,
      }}
    />
  );

  if (!business.plan?.features.includes("expenses")) {
    return (
      <>
        {jsonLd}
        <UpgradeNotice feature="Expense tracking" planName={business.plan?.name ?? null} />
      </>
    );
  }

  const [data, summary, categories] = await Promise.all([
    getExpenses({ businessId: business.id, q, categoryId: category, from, to, page: Number(page ?? 1) }),
    getExpensesSummary(business.id),
    getExpenseCategories(business.id),
  ]);

  return (
    <>
      {jsonLd}
      <Expenses business={business} data={data} summary={summary} categories={categories} filters={{ q, categoryId: category, from, to }} />
    </>
  );
}
