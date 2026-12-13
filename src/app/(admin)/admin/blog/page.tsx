import type { Metadata } from "next";
import AdminBlogList from "@/components/admin-blog/AdminBlogList";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { getAdminPosts } from "@/features/blog/api";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "Blog posts",
  description: "Write, publish and manage the NaijaBiz blog.",
  path: "/admin/blog",
  type: "website",
  noIndex: true,
});

export default async function Page() {
  const posts = await getAdminPosts();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Blog posts",
          url: `${SITE_URL}/admin/blog`,
        }}
      />
      <AdminBlogList posts={posts} />
    </>
  );
}
