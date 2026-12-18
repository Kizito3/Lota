import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostDetails from "@/components/blog/PostDetails";
import JsonLd from "@/components/ui/JsonLD";
import { APP_NAME, SITE_URL } from "@/constants";
import { getPublishedPostBySlug, getPublishedPosts } from "@/features/blog/api";
import { buildMetadata } from "@/library/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  return buildMetadata({
    type: "article",
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.coverImageUrl ?? undefined,
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: [post.authorName],
    tags: post.tags,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  // Suggest the newest other posts. The first page of the list is already cached.
  const { posts } = await getPublishedPosts({ page: 1 });
  const related = posts.filter((item) => item.id !== post.id).slice(0, 3);
  const url = `${SITE_URL}/blog/${post.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BlogPosting",
              "@id": `${url}#post`,
              headline: post.title,
              description: post.excerpt,
              url,
              image: post.coverImageUrl ?? undefined,
              mainEntityOfPage: url,
              datePublished: post.publishedAt,
              dateModified: post.updatedAt,
              keywords: post.tags.join(", "),
              inLanguage: "en-NG",
              author: { "@type": "Person", name: post.authorName },
              publisher: { "@type": "Organization", name: APP_NAME, url: SITE_URL },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
                { "@type": "ListItem", position: 3, name: post.title, item: url },
              ],
            },
          ],
        }}
      />
      <PostDetails post={post} related={related} />
    </>
  );
}
