import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";
import JsonLd from "@/components/ui/JsonLD";
import { safeNextPath } from "@/library/next-path";
import { buildMetadata } from "@/library/seo";
import { APP_NAME, SITE_URL } from "@/constants";

const description = "Sign in to NaijaBiz to manage your sales, stock, customers and staff.";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description,
  path: "/login",
  noIndex: true,
});

type Props = {
  searchParams: Promise<{ next?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const { next } = await searchParams;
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
      <LoginForm next={safeNextPath(next)} />
    </>
  );
}
