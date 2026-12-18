import type { Metadata } from "next";
import LegalDocument, { type LegalSection } from "@/components/legal";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { buildMetadata } from "@/library/seo";

const description = "What LOTA collects, why, who helps us process it, and your rights under Nigerian data protection law.";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description,
  path: "/privacy",
  type: "website",
});

const sections: LegalSection[] = [
  {
    heading: "What we collect",
    points: [
      "Account details: your name, email address and password. The password is stored only in scrambled form by our sign-in provider.",
      "Business details: name, category, phone number, email and address.",
      "The records you and your staff enter: products and photos, sales, expenses, invoices, suppliers, and customers' names, phone numbers, emails, addresses and debts.",
      "Subscription payments: amounts, dates and the payment record Paystack sends us, which can include the card type and last four digits. We never receive your full card number or PIN.",
      "An activity log of important actions in your business, such as who recorded or changed something.",
    ],
  },
  {
    heading: "Why we use it",
    paragraphs: [
      "To provide the service you signed up for, take payment, keep accounts secure, help you when you ask and meet legal duties. We do not sell your data or share it for advertising.",
      "We email you product news and offers only if you agree. You can turn this off at any time from your account menu.",
    ],
  },
  {
    heading: "Your customers' details",
    paragraphs: [
      "For the details of your customers, suppliers and staff, your business decides what is recorded and why, and we process it on your behalf. Only record what you need, and let people know you keep it.",
    ],
  },
  {
    heading: "When our staff can see your records",
    paragraphs: [
      "To help you, or to look into a possible breach of our terms, our staff may view your account. That view cannot change anything, and each one is logged.",
    ],
  },
  {
    heading: "Who else handles it",
    points: [
      "Neon: our database and sign-in, hosted in the United States.",
      "Cloudflare: storage for product photos.",
      "Paystack: subscription payments.",
      "Our hosting provider, which runs the website.",
      "We may also share information when the law requires us to.",
    ],
  },
  {
    heading: "Links you share",
    paragraphs: ["An invoice link can be opened by anyone who has it, so send it only to the person it is for."],
  },
  {
    heading: "Cookies",
    paragraphs: ["We use cookies to keep you signed in, and your browser may remember your display settings. We do not use advertising cookies."],
  },
  {
    heading: "Keeping and protecting it",
    paragraphs: [
      "Each business can see only its own records, and staff see what their role allows. We keep your data while your account exists. You can ask us to delete it; some payment records may be kept where the law requires.",
    ],
  },
  {
    heading: "Your rights",
    paragraphs: [
      "Under the Nigeria Data Protection Act 2023 you can ask to see, correct or delete your personal data, object to how it is used or ask for a copy. You can also complain to the Nigeria Data Protection Commission.",
      "If you are a customer of a business that uses LOTA, ask that business first; we will help them respond.",
    ],
  },
  {
    heading: "Changes",
    paragraphs: ["If this policy changes, we will update this page and tell account owners about important changes."],
  },
];

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Privacy Policy | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/privacy`,
        }}
      />
      <LegalDocument
        title="Privacy Policy"
        updated="18 December 2026"
        intro={`This policy explains what ${APP_NAME} collects and what we do with it.`}
        sections={sections}
        contactEmail={process.env.SUPPORT_EMAIL}
      />
    </>
  );
}
