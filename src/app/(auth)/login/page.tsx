import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";
import JsonLd from "@/components/ui/JsonLD";
import { buildMetadata } from "@/library/seo";
import { APP_NAME, SITE_URL } from "@/constants";

const description = "Sign in to NaijaBiz to manage your sales, stock, customers and staff.";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description,
  path: "/login",
  noIndex: true,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Sign in | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/login`,
        }}
      />
      <LoginForm />
    </>
  );
}
