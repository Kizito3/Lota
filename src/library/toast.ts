import { toast } from "sonner";
import type { HttpError } from "@/http/client";

export function showSuccess(message: string) {
  toast.success(message);
}

export function showError(message: string) {
  toast.error(message);
}

/** Shows the API's own message for a failed request, falling back to a general one. */
export function showApiError(error: HttpError) {
  const data = error.data as ApiErrorResponse | undefined;
  const fieldMessage = data?.errors?.[0]?.message;
  showError(
    fieldMessage ?? data?.message ?? data?.error?.message ?? "Something went wrong. Please try again.",
  );
}
