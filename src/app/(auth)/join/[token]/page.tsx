import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JoinInvitation from "@/components/team/JoinInvitation";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { getInvitePreview } from "@/features/team/api";
import { getSessionUser } from "@/library/auth/session";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const invite = await getInvitePreview(token);

  return buildMetadata({
    title: invite ? `Join ${invite.businessName}` : "Invitation",
    description: "Accept your invitation to join a business on NaijaBiz.",
    path: `/join/${token}`,
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { token } = await params;
  const invite = await getInvitePreview(token);
  if (!invite) notFound();
  const user = await getSessionUser();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Join ${invite.businessName} | ${APP_NAME}`,
          description: "Accept your invitation to join a business on NaijaBiz.",
          url: `${SITE_URL}/join/${token}`,
        }}
      />
      <JoinInvitation token={token} invite={invite} signedInAs={user?.email ?? null} />
    </>
  );
}
