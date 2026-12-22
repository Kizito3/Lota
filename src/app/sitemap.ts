import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants";
import { getSitemapPosts } from "@/features/blog/api";

/** Rebuilt at most every five minutes, and as soon as an admin saves a post. */
export const revalidate = 300;

const PAGES = ["/", "/pricing", "/blog", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getSitemapPosts();
  const url = (path: string) => new URL(path, SITE_URL).toString();

  return [
    ...PAGES.map((path) => ({ url: url(path) })),
    ...posts.map((post) => ({ url: url(`/blog/${post.slug}`), lastModified: post.updatedAt })),
  ];
}
