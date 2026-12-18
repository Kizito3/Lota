import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { buildMetadata } from "@/library/seo";

const description = "Get an email link for choosing a new LOTA password.";

export const metadata: Metadata = buildMetadata({
  title: "Forgot password",
  description,
  path: "/forgot-password",
  noIndex: true,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Forgot password | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/forgot-password`,
        }}
      />
      <ForgotPasswordForm />
    </>
  );
}
