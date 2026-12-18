import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CoverImage from "@/components/ui/CoverImage";
import FinalCta from "@/components/ui/FinalCta";
import MarkdownContent from "@/components/ui/MarkdownContent";
import Reveal from "@/components/ui/Reveal";
import { formatDate } from "@/library/date";
import PostCard from "./PostCard";

interface Props {
  post: BlogPost;
  /** Other posts to suggest after this one. */
  related: BlogPostSummary[];
}

const PostDetails = ({ post, related }: Props) => {
  return (
    <>
      <article className="mx-auto max-w-3xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All posts
        </Link>

        <Reveal>
          <header className="mt-8">
            {post.tags.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <li key={tag} className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}
            <h1 className="mt-5 font-display text-4xl leading-[1.05] sm:text-6xl">{post.title}</h1>
            <p className="mt-5 text-lg text-muted-foreground">{post.excerpt}</p>
            <p className="mt-6 text-sm text-muted-foreground">
              By {post.authorName} · <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time> ·{" "}
              {post.readingMinutes} min read
            </p>
          </header>
        </Reveal>

        {post.coverImageUrl ? <CoverImage src={post.coverImageUrl} alt="" className="mt-8 rounded-[1.75rem]" /> : null}

        <hr className="my-10 border-border" />
        <MarkdownContent>{post.content}</MarkdownContent>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <h2 id="related-heading" className="font-display text-3xl sm:text-4xl">
            More from the blog
          </h2>
          <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, index) => (
              <PostCard key={item.id} post={item} index={index} />
            ))}
          </ul>
        </section>
      ) : null}

      <FinalCta />
    </>
  );
};

export default PostDetails;
