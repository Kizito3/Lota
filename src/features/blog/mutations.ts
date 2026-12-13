import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { createBlogPost, deleteBlogPost, updateBlogPost } from "./client-safe";

export const useCreateBlogPost = () => {
  return useMutation<SavedBlogPost, ActionError, BlogPostBody>({
    mutationFn: createBlogPost,
    onSuccess: (post) => showSuccess(post.status === "published" ? "Post published" : "Draft saved"),
    onError: showActionError,
  });
};

export const useUpdateBlogPost = () => {
  return useMutation<SavedBlogPost, ActionError, UpdateBlogPostParams>({
    mutationFn: updateBlogPost,
    onSuccess: (post) => showSuccess(post.status === "published" ? "Post published" : "Draft saved"),
    onError: showActionError,
  });
};

export const useDeleteBlogPost = () => {
  return useMutation<{ id: string }, ActionError, string>({
    mutationFn: deleteBlogPost,
    onSuccess: () => showSuccess("Post deleted"),
    onError: showActionError,
  });
};
