import type { Metadata } from "next";
import BlogIndex from "@/components/blog";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { getPublishedPosts } from "@/features/blog/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  searchParams: Promise<{ page?: string }>;
};

const description =
  "Practical advice on stock, sales, customer credit and growing a small business in Nigeria, from the NaijaBiz team.";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { page } = await searchParams;
  const current = Number(page ?? 1);

  return buildMetadata({
    title: current > 1 ? `Blog, page ${current}` : "Blog",
    description,
    path: current > 1 ? `/blog?page=${current}` : "/blog",
    type: "website",
  });
}

export default async function Page({ searchParams }: Props) {
  const { page } = await searchParams;
  const data = await getPublishedPosts({ page: Number(page ?? 1) });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          "@id": `${SITE_URL}/blog#blog`,
          name: `${APP_NAME} blog`,
          description,
          url: `${SITE_URL}/blog`,
          inLanguage: "en-NG",
          publisher: { "@id": `${SITE_URL}/#organization` },
          blogPost: data.posts.map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt,
            url: `${SITE_URL}/blog/${post.slug}`,
            datePublished: post.publishedAt,
            author: { "@type": "Person", name: post.authorName },
          })),
        }}
      />
      <BlogIndex data={data} />
    </>
  );
}
