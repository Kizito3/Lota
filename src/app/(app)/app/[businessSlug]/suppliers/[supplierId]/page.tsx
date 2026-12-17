import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import SupplierProfile from "@/components/suppliers/Profile";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getSupplier } from "@/features/suppliers/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; supplierId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, supplierId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const supplier = business && business.role !== "cashier" ? await getSupplier(business.id, supplierId) : null;

  return buildMetadata({
    title: supplier ? supplier.name : "Supplier",
    description: "Supplier profile, orders and payments.",
    path: `/app/${businessSlug}/suppliers/${supplierId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, supplierId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "cashier") redirect(`/app/${business.slug}/dashboard`);

  const supplier = await getSupplier(business.id, supplierId);
  if (!supplier) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          name: supplier.name,
          url: `${SITE_URL}/app/${business.slug}/suppliers/${supplier.id}`,
        }}
      />
      <SupplierProfile business={business} supplier={supplier} />
    </>
  );
}
