import { toast } from "sonner";
import { ActionError } from "@/library/action-result";

export function showSuccess(message: string) {
  toast.success(message);
}

export function showError(message: string) {
  toast.error(message);
}

/** Shows the server's own message for a failed action, falling back to a general one. */
export function showActionError(error: Error) {
  const message =
    error instanceof ActionError
      ? (error.errors?.[0]?.message ?? error.message)
      : "Something went wrong. Please try again.";
  showError(message);
}
