"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeleteBlogPost } from "@/features/blog/mutations";

interface Props {
  id: string;
  title: string;
}

/** Asks "Delete?" in place before removing a post, so one stray tap cannot delete it. */
const DeletePostButton = ({ id, title }: Props) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const deletePost = useDeleteBlogPost();

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" size="icon-sm" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
        <span className="sr-only">Delete {title}</span>
      </Button>
    );
  }

  return (
    <span className="flex items-center gap-1" role="group" aria-label={`Confirm deleting ${title}`}>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={deletePost.isPending}
        onClick={() => deletePost.mutate(id, { onSuccess: () => router.refresh() })}
      >
        {deletePost.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Delete
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
        Keep
      </Button>
    </span>
  );
};

export default DeletePostButton;
