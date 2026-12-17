import type { Metadata } from "next";
import RegisterForm from "@/components/auth/RegisterForm";
import JsonLd from "@/components/ui/JsonLD";
import { safeNextPath } from "@/library/next-path";
import { buildMetadata } from "@/library/seo";
import { APP_NAME, SITE_URL } from "@/constants";

const description =
  "Create a NaijaBiz account and start a 14-day free trial. Track sales, stock and customer debts from your phone.";

export const metadata: Metadata = buildMetadata({
  title: "Create your account",
  description,
  path: "/register",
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
          name: `Create your account | ${APP_NAME}`,
          description,
          url: `${SITE_URL}/register`,
        }}
      />
      <RegisterForm next={safeNextPath(next)} />
    </>
  );
}
