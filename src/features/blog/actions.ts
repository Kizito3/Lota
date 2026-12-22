"use server";

import { revalidatePath, updateTag } from "next/cache";
import { ensureProfile } from "@/features/account/data";
import { runAction } from "@/library/actions";
import { requireAdmin } from "@/library/auth/admin";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { BLOG_CACHE_TAG } from "./api";
import { blogPostSchema } from "./schemas";

/** Makes the public blog pages show the change straight away instead of after the cache expires. */
function refreshPublicBlog() {
  updateTag(BLOG_CACHE_TAG);
  revalidatePath("/blog", "layout");
  revalidatePath("/sitemap.xml");
}

export async function createBlogPostAction(input: BlogPostBody): Promise<ActionResult<SavedBlogPost>> {
  return runAction(async () => {
    const user = await requireAdmin();
    const body = blogPostSchema.parse(input);

    const saved = await withUser(user.id, async (db) => {
      await ensureProfile(db, user);
      const { rows } = await db.query<SavedBlogPost>(
        `insert into blog_posts
           (slug, title, excerpt, content_md, tags, status, author_id, author_name, published_at, cover_image_url)
         values ($1, $2, $3, $4, $5, $6, $7, $8, case when $6 = 'published' then now() end, $9)
         returning id, slug, status`,
        [body.slug, body.title, body.excerpt, body.content, body.tags, body.status, user.id, user.name, body.coverImageUrl || null],
      );
      const row = rows[0];
      if (!row) throw new AppError("Could not save the post.");
      return row;
    });

    refreshPublicBlog();
    return saved;
  });
}

export async function updateBlogPostAction({ id, body: input }: UpdateBlogPostParams): Promise<ActionResult<SavedBlogPost>> {
  return runAction(async () => {
    const user = await requireAdmin();
    const body = blogPostSchema.parse(input);

    const saved = await withUser(user.id, async (db) => {
      // The date a post first went live is kept when it is unpublished and published again.
      const { rows } = await db.query<SavedBlogPost>(
        `update blog_posts set
           slug = $2, title = $3, excerpt = $4, content_md = $5, tags = $6, status = $7, cover_image_url = $8,
           published_at = case when $7 = 'published' then coalesce(published_at, now()) else published_at end
         where id = $1
         returning id, slug, status`,
        [id, body.slug, body.title, body.excerpt, body.content, body.tags, body.status, body.coverImageUrl || null],
      );
      const row = rows[0];
      if (!row) throw new AppError("Post not found.");
      return row;
    });

    refreshPublicBlog();
    return saved;
  });
}

export async function deleteBlogPostAction(id: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireAdmin();

    await withUser(user.id, async (db) => {
      const { rowCount } = await db.query(`delete from blog_posts where id = $1`, [id]);
      if (!rowCount) throw new AppError("Post not found.");
    });

    refreshPublicBlog();
    return { id };
  });
}
