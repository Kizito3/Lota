import "server-only";
import { toFailure } from "@/library/db/errors";
import { requireUser, type SessionUser } from "@/library/auth/session";

/**
 * Runs the body of a server action for the signed-in user and turns the outcome into an
 * `ActionResult`. Thrown errors never reach the browser as-is (Next hides their messages in
 * production), so every failure is returned as `{ success: false, message }` instead.
 */
export async function runAction<T>(handler: (user: SessionUser) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const user = await requireUser();
    return { success: true, data: await handler(user) };
  } catch (error) {
    return toFailure(error);
  }
}
