import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { requireAdmin } from "@/library/auth/admin";
import { queryPublic, withUser } from "@/library/db/pool";

export const BLOG_PAGE_SIZE = 9;

/** Tag that the admin actions expire when a post changes. */
export const BLOG_CACHE_TAG = "blog";

// About 200 words a minute, never less than a minute. Same rule as `library/reading-time`.
const READING_MINUTES = `greatest(1, ceil(coalesce(array_length(regexp_split_to_array(trim(content_md), '\\s+'), 1), 0) / 200.0))::int`;

const SUMMARY_COLUMNS = `id, slug, title, excerpt, tags, cover_image_url as "coverImageUrl",
  author_name as "authorName",
  published_at as "publishedAt", ${READING_MINUTES} as "readingMinutes"`;

/** Published posts, newest first, one page at a time. Public, so cached until a post changes. */
const loadPublishedPosts = unstable_cache(
  async (page: number): Promise<BlogPostPage> => {
    const [{ total } = { total: 0 }] = await queryPublic<{ total: number }>(
      `select count(*)::int as total from blog_posts where status = 'published'`,
    );
    const pageCount = Math.max(1, Math.ceil(total / BLOG_PAGE_SIZE));
    const current = Math.min(Math.max(1, page), pageCount);

    const posts = await queryPublic<BlogPostSummary>(
      `select ${SUMMARY_COLUMNS}
       from blog_posts where status = 'published'
       order by published_at desc, id
       limit $1 offset $2`,
      [BLOG_PAGE_SIZE, (current - 1) * BLOG_PAGE_SIZE],
    );
    return { posts, page: current, pageCount, total };
  },
  ["blog-posts"],
  { tags: [BLOG_CACHE_TAG], revalidate: 300 },
);

export async function getPublishedPosts({ page = 1 }: GetBlogPostsParams = {}) {
  return loadPublishedPosts(Number.isFinite(page) ? Math.trunc(page) : 1);
}

/** One published post by its web address, or null when there is none. */
export const getPublishedPostBySlug = unstable_cache(
  async (slug: string): Promise<BlogPost | null> => {
    const rows = await queryPublic<BlogPost>(
      `select ${SUMMARY_COLUMNS}, content_md as content, updated_at as "updatedAt"
       from blog_posts where status = 'published' and slug = $1`,
      [slug],
    );
    return rows[0] ?? null;
  },
  ["blog-post"],
  { tags: [BLOG_CACHE_TAG], revalidate: 300 },
);

/** Address and last edit of every published post, for the sitemap. */
export const getSitemapPosts = unstable_cache(
  async (): Promise<SitemapPost[]> =>
    queryPublic<SitemapPost>(
      `select slug, updated_at as "updatedAt"
       from blog_posts where status = 'published'
       order by published_at desc, id`,
    ),
  ["blog-sitemap"],
  { tags: [BLOG_CACHE_TAG], revalidate: 300 },
);

/** Every post, drafts included, most recently edited first. Super admins only. */
export const getAdminPosts = cache(async (): Promise<AdminBlogPostSummary[]> => {
  const user = await requireAdmin();
  return withUser(user.id, async (db) => {
    const { rows } = await db.query<AdminBlogPostSummary>(
      `select id, slug, title, status, author_name as "authorName",
              published_at as "publishedAt", updated_at as "updatedAt", ${READING_MINUTES} as "readingMinutes"
       from blog_posts order by updated_at desc`,
    );
    return rows;
  });
});

/** One post for the editor, or null when the id matches nothing. Super admins only. */
export const getAdminPost = cache(async (id: string): Promise<AdminBlogPost | null> => {
  const user = await requireAdmin();
  // A malformed id can never match, and Postgres would reject it as invalid input.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;

  return withUser(user.id, async (db) => {
    const { rows } = await db.query<AdminBlogPost>(
      `select id, slug, title, excerpt, content_md as content, tags, status,
              cover_image_url as "coverImageUrl",
              published_at as "publishedAt"
       from blog_posts where id = $1`,
      [id],
    );
    return rows[0] ?? null;
  });
});
