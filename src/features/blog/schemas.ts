import { z } from "zod";

// One set of rules for both sides: the editor uses the form schema to show mistakes next to the
// field, and the server action runs the body schema again before anything is saved.

const MAX_TAGS = 8;

/** Splits "tips, stock control" into ["tips", "stock control"]: trimmed, lowercase, no repeats. */
export function parseTags(value: string): string[] {
  const tags = value
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

const fields = {
  title: z.string().trim().min(1, "Enter a title.").max(160, "Keep the title under 160 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter a web address.")
    .max(120, "Keep the web address under 120 characters.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens, e.g. how-to-count-stock."),
  excerpt: z
    .string()
    .trim()
    .min(1, "Write a short summary.")
    .max(320, "Keep the summary under 320 characters."),
  content: z
    .string()
    .trim()
    .min(1, "Write the post.")
    .max(100_000, "This post is too long. Split it into two."),
  coverImageUrl: z.union(
    [z.literal(""), z.url({ protocol: /^https$/ }).max(2000)],
    "Paste a full image address that starts with https://",
  ),
  status: z.enum(["draft", "published"]),
};

export const blogPostFormSchema = z.object({
  ...fields,
  tags: z
    .string()
    .trim()
    .max(200, "Use fewer or shorter tags.")
    .refine((value) => parseTags(value).length <= MAX_TAGS, `Use up to ${MAX_TAGS} tags.`),
});

export const blogPostSchema = z.object({
  ...fields,
  tags: z.array(z.string().trim().min(1).max(30, "Keep each tag under 30 characters.")).max(MAX_TAGS, `Use up to ${MAX_TAGS} tags.`),
});

export type BlogPostFormValues = z.infer<typeof blogPostFormSchema>;
