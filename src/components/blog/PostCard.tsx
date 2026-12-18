import Link from "next/link";
import CoverImage from "@/components/ui/CoverImage";
import Reveal from "@/components/ui/Reveal";
import { formatDate } from "@/library/date";

const TONES = ["bg-grain-emerald", "bg-grain-mint", "bg-grain-gold"] as const;

/** Gives each post the same gradient every time, picked from its web address. */
function toneFor(slug: string) {
  let sum = 0;
  for (const char of slug) sum += char.charCodeAt(0);
  return TONES[sum % TONES.length];
}

interface Props {
  post: BlogPostSummary;
  index?: number;
}

const PostCard = ({ post, index = 0 }: Props) => {
  const tone = toneFor(post.slug);
  const dark = tone === "bg-grain-emerald";

  return (
    <Reveal as="li" delay={(index % 3) * 0.1}>
      <article className="group relative flex h-full flex-col">
        <div
          aria-hidden="true"
          className={`grain relative flex h-44 items-end overflow-hidden rounded-[1.75rem] p-5 transition-transform duration-500 group-hover:-translate-y-1 ${tone}`}
        >
          {post.coverImageUrl ? <CoverImage src={post.coverImageUrl} alt="" fill /> : null}
          {post.tags[0] ? (
            <span
              className={`relative rounded-full px-3 py-1 text-xs font-medium ${
                dark && !post.coverImageUrl ? "bg-primary-foreground/15 text-primary-foreground" : "bg-card/70 text-foreground"
              }`}
            >
              {post.tags[0]}
            </span>
          ) : null}
        </div>
        <h2 className="mt-5 font-display text-2xl leading-tight">
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
        <p className="mt-auto pt-5 text-xs text-muted-foreground">
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time> · {post.readingMinutes} min read
        </p>
      </article>
    </Reveal>
  );
};

export default PostCard;
