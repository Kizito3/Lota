import Link from "next/link";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { cn } from "@/library/utils";
import DeletePostButton from "./DeletePostButton";

interface Props {
  posts: AdminBlogPostSummary[];
}

const AdminBlogList = ({ posts }: Props) => {
  return (
    <div className="grid max-w-4xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Blog posts</h1>
          <p className="text-muted-foreground">Write in markdown. Drafts stay private until you publish them.</p>
        </div>
        <Link href="/admin/blog/new" className={cn(buttonVariants(), "h-11 rounded-full px-5")}>
          <Plus aria-hidden="true" />
          New post
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">No posts yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Write your first post to start the blog.</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {posts.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4 sm:p-5">
              <div className="grid min-w-0 flex-1 gap-1">
                <Link href={`/admin/blog/${post.id}`} className="truncate font-medium hover:underline">
                  {post.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  /blog/{post.slug} · Edited <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time> · {post.readingMinutes} min read
                </p>
              </div>
              <Badge variant={post.status === "published" ? "default" : "secondary"} className="rounded-full">
                {post.status === "published" ? "Published" : "Draft"}
              </Badge>
              <div className="flex items-center gap-1">
                {post.status === "published" ? (
                  <Link
                    href={`/blog/${post.slug}`}
                    className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                  >
                    <ExternalLink aria-hidden="true" />
                    <span className="sr-only">View {post.title} on the blog</span>
                  </Link>
                ) : null}
                <Link
                  href={`/admin/blog/${post.id}`}
                  className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                >
                  <Pencil aria-hidden="true" />
                  <span className="sr-only">Edit {post.title}</span>
                </Link>
                <DeletePostButton id={post.id} title={post.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminBlogList;
