"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import CoverImage from "@/components/ui/CoverImage";
import FormField from "@/components/ui/FormField";
import { Input } from "@/components/ui/input";
import MarkdownContent from "@/components/ui/MarkdownContent";
import { Textarea } from "@/components/ui/textarea";
import { useCreateBlogPost, useUpdateBlogPost } from "@/features/blog/mutations";
import { blogPostFormSchema, parseTags, type BlogPostFormValues } from "@/features/blog/schemas";
import { readingMinutes } from "@/library/reading-time";
import { slugify } from "@/library/slug";
import { cn } from "@/library/utils";

interface Props {
  /** The post being edited. Leave out to write a new one. */
  post?: AdminBlogPost;
}

type Pane = "write" | "preview";

const PostEditor = ({ post }: Props) => {
  const router = useRouter();
  const createPost = useCreateBlogPost();
  const updatePost = useUpdateBlogPost();
  const [pane, setPane] = useState<Pane>("write");
  // A new post's address follows its title until the author edits the address themselves.
  const [slugTouched, setSlugTouched] = useState(!!post);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<BlogPostFormValues>({
    resolver: zodResolver(blogPostFormSchema),
    defaultValues: {
      title: post?.title ?? "",
      slug: post?.slug ?? "",
      excerpt: post?.excerpt ?? "",
      content: post?.content ?? "",
      tags: post?.tags.join(", ") ?? "",
      coverImageUrl: post?.coverImageUrl ?? "",
      status: post?.status ?? "draft",
    },
  });

  const content = useWatch({ control, name: "content" });
  const slug = useWatch({ control, name: "slug" });
  const coverImageUrl = useWatch({ control, name: "coverImageUrl" });
  const saving = createPost.isPending || updatePost.isPending;

  const titleField = register("title");
  const slugField = register("slug");

  const save = (status: BlogStatus) =>
    handleSubmit((values) => {
      const body: BlogPostBody = { ...values, status, tags: parseTags(values.tags) };
      const onSuccess = (saved: SavedBlogPost) => {
        if (post) router.refresh();
        else router.replace(`/admin/blog/${saved.id}`);
      };

      if (post) updatePost.mutate({ id: post.id, body }, { onSuccess });
      else createPost.mutate(body, { onSuccess });
    });

  const published = post?.status === "published";

  return (
    <div className="grid max-w-4xl gap-8">
      <div className="grid gap-3">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All posts
        </Link>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{post ? "Edit post" : "New post"}</h1>
      </div>

      <form onSubmit={save(post?.status ?? "draft")} noValidate className="grid gap-6">
        <section className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="details-heading">
          <h2 id="details-heading" className="font-medium">
            Details
          </h2>
          <FormField id="title" label="Title" error={errors.title?.message}>
            <Input
              id="title"
              aria-invalid={!!errors.title}
              aria-describedby="title-message"
              className="h-11"
              {...titleField}
              onChange={(event) => {
                void titleField.onChange(event);
                if (!slugTouched) setValue("slug", slugify(event.target.value, 100), { shouldValidate: false });
              }}
            />
          </FormField>
          <FormField
            id="slug"
            label="Web address"
            hint={`Shown as /blog/${slug || "your-address"}`}
            error={errors.slug?.message}
          >
            <Input
              id="slug"
              aria-invalid={!!errors.slug}
              aria-describedby="slug-message"
              className="h-11"
              autoCapitalize="none"
              spellCheck={false}
              {...slugField}
              onChange={(event) => {
                setSlugTouched(true);
                void slugField.onChange(event);
              }}
            />
          </FormField>
          <FormField id="excerpt" label="Summary" hint="Shown on the blog list and in link previews." error={errors.excerpt?.message}>
            <Textarea
              id="excerpt"
              rows={3}
              aria-invalid={!!errors.excerpt}
              aria-describedby="excerpt-message"
              {...register("excerpt")}
            />
          </FormField>
          <FormField
            id="coverImageUrl"
            label="Cover image URL"
            optional
            hint="A link starting with https://. A wide picture works best."
            error={errors.coverImageUrl?.message}
          >
            <Input
              id="coverImageUrl"
              type="url"
              inputMode="url"
              aria-invalid={!!errors.coverImageUrl}
              aria-describedby="coverImageUrl-message"
              className="h-11"
              {...register("coverImageUrl")}
            />
          </FormField>
          {coverImageUrl?.startsWith("https://") ? (
            <CoverImage src={coverImageUrl} alt="Cover preview" className="rounded-xl" />
          ) : null}
          <FormField id="tags" label="Tags" optional hint="Separate with commas, e.g. stock, tips" error={errors.tags?.message}>
            <Input id="tags" aria-invalid={!!errors.tags} aria-describedby="tags-message" className="h-11" {...register("tags")} />
          </FormField>
        </section>

        <section className="grid gap-4 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="content-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="content-heading" className="font-medium">
              Content
              <span className="ml-3 text-sm font-normal text-muted-foreground">{readingMinutes(content)} min read</span>
            </h2>
            <div role="group" aria-label="Editor view" className="flex rounded-full border p-1 text-sm">
              {(["write", "preview"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={pane === value}
                  onClick={() => setPane(value)}
                  className={cn(
                    "h-8 rounded-full px-4 capitalize transition-colors",
                    pane === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div hidden={pane !== "write"}>
            <FormField id="content" label="Markdown" error={errors.content?.message}>
              <Textarea
                id="content"
                rows={22}
                spellCheck
                aria-invalid={!!errors.content}
                aria-describedby="content-message"
                className="min-h-96 font-mono text-sm leading-6"
                placeholder={"## A heading\n\nWrite in **markdown**. Lists, links, tables and images work too."}
                {...register("content")}
              />
            </FormField>
          </div>
          {pane === "preview" ? (
            <div className="min-h-96 rounded-xl border p-5 sm:p-7" aria-live="polite">
              {content.trim() ? (
                <MarkdownContent>{content}</MarkdownContent>
              ) : (
                <p className="text-muted-foreground">Nothing to preview yet.</p>
              )}
            </div>
          ) : null}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" className="h-11 rounded-full px-6" disabled={saving} onClick={save("published")}>
            {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {published ? "Save and keep published" : "Publish"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full px-6"
            disabled={saving}
            onClick={save("draft")}
          >
            {published ? "Unpublish and save draft" : "Save draft"}
          </Button>
          {post && published ? (
            <Link href={`/blog/${post.slug}`} className="text-sm font-medium text-primary underline underline-offset-4">
              View post
            </Link>
          ) : null}
        </div>
      </form>
    </div>
  );
};

export default PostEditor;
