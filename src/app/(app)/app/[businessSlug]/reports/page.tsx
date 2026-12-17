import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Reports from "@/components/reports";
import DebtsSection from "@/components/reports/DebtsSection";
import ProfitSection from "@/components/reports/ProfitSection";
import SalesSection from "@/components/reports/SalesSection";
import StockSection from "@/components/reports/StockSection";
import JsonLd from "@/components/ui/JsonLD";
import UpgradeNotice from "@/components/ui/UpgradeNotice";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getDebtsReport, getProfitReport, getSalesReport, getStockReport } from "@/features/reports/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ tab?: string; from?: string; to?: string }>;
};

const TABS: ReportTab[] = ["sales", "profit", "stock", "debts"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);

  return buildMetadata({
    title: business ? `${business.name} reports` : "Reports",
    description: "Sales, profit, stock and debt reports.",
    path: `/app/${businessSlug}/reports`,
    noIndex: true,
  });
}

export default async function Page({ params, searchParams }: Props) {
  const { businessSlug } = await params;
  const { tab: requested, from, to } = await searchParams;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  // Reports show profit and debts, so they are for owners and managers.
  if (business.role !== "owner" && business.role !== "manager") redirect(`/app/${business.slug}/dashboard`);

  const tab = TABS.find((value) => value === requested) ?? "sales";
  const features = business.plan?.features ?? [];
  const jsonLd = (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${business.name} reports`,
        description: "Sales, profit, stock and debt reports.",
        url: `${SITE_URL}/app/${business.slug}/reports`,
      }}
    />
  );

  if (tab !== "sales" && !features.includes("advanced_reports")) {
    return (
      <>
        {jsonLd}
        <Reports business={business} tab={tab}>
          <UpgradeNotice feature="Profit, stock and debt reports" planName={business.plan?.name ?? null} />
        </Reports>
      </>
    );
  }
  if (!features.includes("basic_reports")) {
    return (
      <>
        {jsonLd}
        <UpgradeNotice feature="Reports" planName={business.plan?.name ?? null} />
      </>
    );
  }

  const query = { businessId: business.id, from, to };

  if (tab === "profit") {
    const report = await getProfitReport(query);
    return (
      <>
        {jsonLd}
        <Reports business={business} tab={tab} range={report.range}>
          <ProfitSection report={report} currency={business.currency} />
        </Reports>
      </>
    );
  }
  if (tab === "stock") {
    const report = await getStockReport(business.id);
    return (
      <>
        {jsonLd}
        <Reports business={business} tab={tab}>
          <StockSection report={report} currency={business.currency} businessSlug={business.slug} />
        </Reports>
      </>
    );
  }
  if (tab === "debts") {
    const report = await getDebtsReport(business.id);
    return (
      <>
        {jsonLd}
        <Reports business={business} tab={tab}>
          <DebtsSection report={report} currency={business.currency} businessSlug={business.slug} />
        </Reports>
      </>
    );
  }

  const report = await getSalesReport(query);
  return (
    <>
      {jsonLd}
      <Reports business={business} tab={tab} range={report.range}>
        <SalesSection report={report} currency={business.currency} />
      </Reports>
    </>
  );
}
