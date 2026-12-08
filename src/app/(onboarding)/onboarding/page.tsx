import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Onboarding from "@/components/onboarding";
import JsonLd from "@/components/ui/JsonLD";
import { getAccount } from "@/features/account/api";
import { buildMetadata } from "@/library/seo";
import { APP_NAME, SITE_URL } from "@/constants";

const description = "Set up your business on NaijaBiz in a few short steps.";

export const metadata: Metadata = buildMetadata({
  title: "Set up your business",
  description,
  path: "/onboarding",
  noIndex: true,
});

export default async function Page() {
  const account = await getAccount();

  const pending = account.businesses.find(
    (business) => business.role === "owner" && !business.onboardingCompleted,
  );
  const ready = account.businesses.find((business) => business.onboardingCompleted);

  if (!pending && ready) {
    redirect(`/app/${ready.slug}/dashboard`);
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Set up your business | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/onboarding`,
        }}
      />
      <Onboarding
        firstName={account.profile.fullName.split(" ")[0] ?? account.profile.fullName}
        pendingBusiness={pending ? { id: pending.id, slug: pending.slug, name: pending.name } : null}
      />
    </>
  );
}
