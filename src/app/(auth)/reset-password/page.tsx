import type { Metadata } from "next";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { buildMetadata } from "@/library/seo";

const description = "Choose a new password for your LOTA account.";

export const metadata: Metadata = buildMetadata({
  title: "Choose a new password",
  description,
  path: "/reset-password",
  noIndex: true,
});

type Props = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const { token, error } = await searchParams;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Choose a new password | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/reset-password`,
        }}
      />
      <ResetPasswordForm token={error ? undefined : token} />
    </>
  );
}
