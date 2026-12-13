import { unwrapAction } from "@/library/action-result";
import { createBlogPostAction, deleteBlogPostAction, updateBlogPostAction } from "./actions";

/** Browser-side wrappers around the blog server actions. A failed action throws an `ActionError`. */

export async function createBlogPost(body: BlogPostBody) {
  return unwrapAction(await createBlogPostAction(body));
}

export async function updateBlogPost(params: UpdateBlogPostParams) {
  return unwrapAction(await updateBlogPostAction(params));
}

export async function deleteBlogPost(id: string) {
  return unwrapAction(await deleteBlogPostAction(id));
}
