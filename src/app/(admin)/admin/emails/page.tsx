import type { Metadata } from "next";
import EmailList from "@/components/admin/EmailList";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getMarketingList } from "@/features/admin/api";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "Email list",
  description: "People who agreed to LOTA marketing email.",
  path: "/admin/emails",
  noIndex: true,
});

export default async function Page() {
  const contacts = await getMarketingList();

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: "Email list", url: `${SITE_URL}/admin/emails` }} />
      <EmailList contacts={contacts} />
    </>
  );
}
