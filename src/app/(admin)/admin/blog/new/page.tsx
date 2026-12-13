import type { Metadata } from "next";
import PostEditor from "@/components/admin-blog/PostEditor";
import JsonLd from "@/components/ui/JsonLD";
import { SITE_URL } from "@/constants";
import { buildMetadata } from "@/library/seo";

export const metadata: Metadata = buildMetadata({
  title: "New blog post",
  description: "Write a new blog post in markdown.",
  path: "/admin/blog/new",
  type: "website",
  noIndex: true,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "New blog post",
          url: `${SITE_URL}/admin/blog/new`,
        }}
      />
      <PostEditor />
    </>
  );
}
