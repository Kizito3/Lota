import Reveal from "@/components/ui/Reveal";
import FinalCta from "@/components/ui/FinalCta";
import Pagination from "@/components/ui/Pagination";
import PostCard from "./PostCard";

interface Props {
  data: BlogPostPage;
}

/** The blog list: heading, a grid of post cards, and page links. */
const BlogIndex = ({ data }: Props) => {
  const { posts, page, pageCount } = data;

  return (
    <>
      <section aria-labelledby="blog-heading" className="mx-auto max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-primary">Blog</p>
          <h1 id="blog-heading" className="mt-3 font-display text-5xl leading-[1.02] sm:text-6xl">
            Ideas for running a <span className="text-primary">better shop</span>
          </h1>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            Practical advice on stock, sales, credit and growing a business in Nigeria.
          </p>
        </Reveal>

        {posts.length === 0 ? (
          <p className="mt-16 text-center text-muted-foreground">
            No posts yet. Please check back soon.
          </p>
        ) : (
          <ul className="mt-16 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </ul>
        )}

        <Pagination page={page} pageCount={pageCount} basePath="/blog" />
      </section>

      <FinalCta />
    </>
  );
};

export default BlogIndex;
