export {};

declare global {
  type BlogStatus = "draft" | "published";

  /** A published post as shown in lists. Dates are ISO strings. */
  interface BlogPostSummary {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    tags: string[];
    coverImageUrl: string | null;
    authorName: string;
    publishedAt: string;
    readingMinutes: number;
  }

  /** A published post with its markdown body. */
  interface BlogPost extends BlogPostSummary {
    content: string;
    updatedAt: string;
  }

  /** What the sitemap lists about a published post. */
  interface SitemapPost {
    slug: string;
    updatedAt: string;
  }

  interface GetBlogPostsParams {
    page?: number;
  }

  interface BlogPostPage {
    posts: BlogPostSummary[];
    page: number;
    pageCount: number;
    total: number;
  }

  /** A row in the admin post list. Drafts have no `publishedAt`. */
  interface AdminBlogPostSummary {
    id: string;
    slug: string;
    title: string;
    status: BlogStatus;
    authorName: string;
    publishedAt: string | null;
    updatedAt: string;
    readingMinutes: number;
  }

  /** A post as the admin editor loads it. */
  interface AdminBlogPost {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    tags: string[];
    coverImageUrl: string | null;
    status: BlogStatus;
    publishedAt: string | null;
  }

  interface BlogPostBody {
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    tags: string[];
    /** An https address, or empty for no image. */
    coverImageUrl: string;
    status: BlogStatus;
  }

  interface UpdateBlogPostParams {
    id: string;
    body: BlogPostBody;
  }

  /** What the admin actions return after a save. */
  interface SavedBlogPost {
    id: string;
    slug: string;
    status: BlogStatus;
  }
}
