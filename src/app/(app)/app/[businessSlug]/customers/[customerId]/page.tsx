import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CustomerProfile from "@/components/customers/Profile";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getBusinessBySlug } from "@/features/businesses/api";
import { getCustomer } from "@/features/customers/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ businessSlug: string; customerId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { businessSlug, customerId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  const customer = business && business.role !== "inventory_manager" ? await getCustomer(business.id, customerId) : null;

  return buildMetadata({
    title: customer ? customer.name : "Customer",
    description: "Customer profile, sales and payments.",
    path: `/app/${businessSlug}/customers/${customerId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { businessSlug, customerId } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) redirect("/app");
  if (business.role === "inventory_manager") redirect(`/app/${business.slug}/dashboard`);

  const customer = await getCustomer(business.id, customerId);
  if (!customer) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          name: customer.name,
          url: `${SITE_URL}/app/${business.slug}/customers/${customer.id}`,
        }}
      />
      <CustomerProfile business={business} customer={customer} />
    </>
  );
}
