import type { Metadata } from "next";
import { notFound } from "next/navigation";
import UserDetails from "@/components/admin/UserDetails";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getAdminUser } from "@/features/admin/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ userId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  return buildMetadata({
    title: "User account",
    description: "One LOTA account and its businesses.",
    path: `/admin/users/${userId}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { userId } = await params;
  const user = await getAdminUser(userId);
  if (!user) notFound();

  return (
    <>
      <JsonLd
        data={{ "@context": "https://schema.org", "@type": "WebPage", name: "User account", url: `${SITE_URL}/admin/users/${user.id}` }}
      />
      <UserDetails user={user} />
    </>
  );
}
