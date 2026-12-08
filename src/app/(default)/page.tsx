import type { Metadata } from "next";
import HomePage from "@/components/marketing";
import { FAQ_ITEMS } from "@/components/marketing/faq-items";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_DESCRIPTION, SITE_URL } from "@/constants";
import { getPlans } from "@/features/plans/api";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: APP_NAME,
  description: SITE_DESCRIPTION,
  path: "/",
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
              "@type": "Organization",
              "@id": `${SITE_URL}/#organization`,
              name: APP_NAME,
              url: SITE_URL,
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              name: APP_NAME,
              url: SITE_URL,
              description: SITE_DESCRIPTION,
              publisher: { "@id": `${SITE_URL}/#organization` },
              inLanguage: "en-NG",
            },
            {
              "@type": "SoftwareApplication",
              name: APP_NAME,
              url: SITE_URL,
              description: SITE_DESCRIPTION,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              publisher: { "@id": `${SITE_URL}/#organization` },
              offers: plans.map((plan) => ({
                "@type": "Offer",
                name: `${plan.name} plan`,
                price: plan.priceMonthly,
                priceCurrency: "NGN",
                url: `${SITE_URL}/#pricing`,
              })),
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQ_ITEMS.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            },
          ],
        }}
      />
      <HomePage plans={plans} />
    </>
  );
}
