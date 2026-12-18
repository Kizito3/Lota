import type { Metadata } from "next";
import LegalDocument, { type LegalSection } from "@/components/legal";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { buildMetadata } from "@/library/seo";

const description = "The rules for using LOTA: accounts, plans, payments, your records and our responsibilities.";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service",
  description,
  path: "/terms",
  type: "website",
});

const sections: LegalSection[] = [
  {
    heading: "Your account",
    points: [
      "Give accurate details and keep your password to yourself. You are responsible for what is done with your account.",
      "The owner of a business decides who joins as staff and what role they have, and is responsible for what staff do in that business.",
      "You must be at least 18, or have permission from someone who is, to run a business account.",
    ],
  },
  {
    heading: "Free trial, plans and payment",
    points: [
      "A new business gets a 14-day free trial with no card needed.",
      "After the trial you choose a plan and pay monthly, every six months or yearly, by card through Paystack.",
      "Subscriptions renew automatically until you cancel. You can cancel at any time and keep access until the end of the period you paid for.",
      "Money already paid is not refunded for unused time, except where the law requires it.",
      "Each plan has limits, such as the number of products, customers and staff. They are shown on the pricing page.",
      "If we change a price, we will tell you at least 30 days before it applies to you.",
    ],
  },
  {
    heading: "If a trial or subscription ends",
    paragraphs: [
      "Your business becomes read-only. You can still see your records, but you cannot add new ones until you choose a plan.",
    ],
  },
  {
    heading: "Your records",
    paragraphs: [
      "The records you enter belong to you. You allow us to store and process them only so that we can provide the service.",
      "You are responsible for their accuracy, and for having the right to record your customers' and suppliers' details.",
    ],
  },
  {
    heading: "Acceptable use",
    points: [
      "Do not use LOTA for anything unlawful or to deceive anyone.",
      "Do not try to get into another business's records, or to break, overload or copy the service.",
      "We may suspend an account that breaks these rules.",
    ],
  },
  {
    heading: "What LOTA is not",
    paragraphs: [
      "LOTA helps you keep records. Its reports are only as good as what is entered, and they are not accounting, tax or legal advice.",
    ],
  },
  {
    heading: "Our responsibility",
    paragraphs: [
      "We work to keep LOTA available and your records safe, but we cannot promise it will never be interrupted or free of mistakes. Keep your own copies of anything you cannot afford to lose.",
      "As far as the law allows, we are not liable for lost profit or other indirect loss, and our total liability to you is limited to what you paid us in the 12 months before the claim.",
    ],
  },
  {
    heading: "Changes and ending",
    paragraphs: [
      "We may update these terms and will say so here; for important changes we will also tell account owners. You can stop using LOTA at any time.",
      "These terms are governed by the laws of the Federal Republic of Nigeria.",
    ],
  },
];

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Terms of Service | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/terms`,
        }}
      />
      <LegalDocument
        title="Terms of Service"
        updated="18 December 2026"
        intro={`By creating an account or using ${APP_NAME} you agree to these terms.`}
        sections={sections}
        contactEmail={process.env.SUPPORT_EMAIL}
      />
    </>
  );
}
