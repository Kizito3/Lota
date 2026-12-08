import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount } from "@/features/account/api";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "Your business",
  description: "Opening your NaijaBiz dashboard.",
  path: "/app",
  noIndex: true,
});

// Entry point after sign-in: sends the user to their business, or to setup if they have none.
// It always redirects, so it renders no content (and no JSON-LD).
export default async function Page() {
  const account = await getAccount();
  const ready = account.businesses.find((business) => business.onboardingCompleted);

  if (ready) redirect(`/app/${ready.slug}/dashboard`);
  redirect("/onboarding");
}
