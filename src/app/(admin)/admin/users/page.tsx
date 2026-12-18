import type { Metadata } from "next";
import UserList from "@/components/admin/UserList";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getAdminUsers } from "@/features/admin/api";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "Users",
  description: "Find, review and suspend LOTA accounts.",
  path: "/admin/users",
  noIndex: true,
});

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export default async function Page({ searchParams }: Props) {
  const { q, page } = await searchParams;
  const search = (q ?? "").trim();
  const result = await getAdminUsers({ search, page: Number(page ?? 1) });

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: "Users", url: `${SITE_URL}/admin/users` }} />
      <UserList result={result} search={search} />
    </>
  );
}
