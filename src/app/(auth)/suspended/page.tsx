import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SuspendedNotice from "@/components/auth/SuspendedNotice";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getRealUser, getSuspension } from "@/library/auth/session";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "Account suspended",
  description: "This LOTA account is suspended.",
  path: "/suspended",
  noIndex: true,
});

export default async function Page() {
  const user = await getRealUser();
  if (!user) redirect("/login");
  const suspension = await getSuspension(user.id);
  if (!suspension) redirect("/app");

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: "Account suspended", url: `${SITE_URL}/suspended` }} />
      <SuspendedNotice reason={suspension.reason} contactEmail={process.env.SUPPORT_EMAIL} />
    </>
  );
}
