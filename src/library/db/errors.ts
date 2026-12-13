import "server-only";
import { ZodError } from "zod";

/** An error whose message is safe to show to the person using the app. */
export class AppError extends Error {
  readonly errors?: ActionFieldError[];

  constructor(message: string, errors?: ActionFieldError[]) {
    super(message);
    this.name = "AppError";
    this.errors = errors;
  }
}

interface PgError {
  code: string;
  message: string;
  constraint?: string;
}

function isPgError(error: unknown): error is PgError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    "severity" in error
  );
}

const UNIQUE_MESSAGES: Record<string, string> = {
  products_sku_idx: "Another product already uses this SKU.",
  products_barcode_idx: "Another product already uses this barcode.",
  customers_phone_idx: "A customer with this phone number already exists.",
  product_categories_name_idx: "A category with this name already exists.",
  expense_categories_name_idx: "A category with this name already exists.",
  blog_posts_slug_idx: "Another post already uses this web address.",
};

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

function failure(message: string, errors?: ActionFieldError[]): ActionFailure {
  return { success: false, message, errors };
}

/** Turns anything thrown while handling an action into a message the user can read. */
export function toFailure(error: unknown): ActionFailure {
  if (error instanceof AppError) return failure(error.message, error.errors);

  if (error instanceof ZodError) {
    return failure(
      error.issues[0]?.message ?? "Some fields are invalid.",
      error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    );
  }

  if (isPgError(error)) {
    switch (error.code) {
      case "28000":
        return failure("Please sign in again.");
      case "42501":
        return failure(
          error.message.startsWith("new row violates") || error.message.startsWith("permission denied")
            ? "You do not have permission to do this."
            : error.message,
        );
      // Raised on purpose by our own SQL functions (validation, plan limit, not found).
      case "NB400":
      case "NB402":
      case "NB404":
        return failure(error.message);
      case "23505":
        return failure((error.constraint && UNIQUE_MESSAGES[error.constraint]) ?? "This record already exists.");
      case "23503":
        return failure("A referenced record does not exist.");
      case "23514":
        return failure("The values entered are not allowed.");
      case "22P02":
        return failure("Invalid identifier or value.");
    }
  }

  console.error("[action] unexpected error", error);
  return failure(GENERIC_MESSAGE);
}
