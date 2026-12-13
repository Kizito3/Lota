import type { Metadata } from "next";
import PricingPage from "@/components/pricing";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_DESCRIPTION, SITE_URL } from "@/constants";
import { getPlans } from "@/features/plans/api";
import { buildMetadata } from "@/library/seo";

const description =
  "Simple monthly prices in naira for NaijaBiz. Every plan starts with a 14-day free trial, with no card needed.";

export const metadata: Metadata = buildMetadata({
  title: "Pricing",
  description,
  path: "/pricing",
  type: "website",
});

export default async function Page() {
  const plans = await getPlans();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${SITE_URL}/pricing#webpage`,
              name: `Pricing | ${APP_NAME}`,
              description,
              url: `${SITE_URL}/pricing`,
              isPartOf: { "@id": `${SITE_URL}/#website` },
            },
            {
              "@type": "SoftwareApplication",
              name: APP_NAME,
              url: SITE_URL,
              description: SITE_DESCRIPTION,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              offers: plans.map((plan) => ({
                "@type": "Offer",
                name: `${plan.name} plan`,
                price: plan.priceMonthly,
                priceCurrency: "NGN",
                url: `${SITE_URL}/pricing`,
              })),
            },
          ],
        }}
      />
      <PricingPage plans={plans} />
    </>
  );
}
