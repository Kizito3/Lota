import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostEditor from "@/components/admin-blog/PostEditor";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getAdminPost } from "@/features/blog/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const post = await getAdminPost(id);
  if (!post) notFound();

  return buildMetadata({
    title: `Edit: ${post.title}`,
    description: `Edit the blog post "${post.title}".`,
    path: `/admin/blog/${post.id}`,
    type: "website",
    noIndex: true,
  });
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const post = await getAdminPost(id);
  if (!post) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `Edit: ${post.title}`,
          url: `${SITE_URL}/admin/blog/${post.id}`,
        }}
      />
      <PostEditor post={post} />
    </>
  );
}
