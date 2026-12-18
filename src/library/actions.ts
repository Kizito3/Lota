import "server-only";
import { AppError, toFailure } from "@/library/db/errors";
import { getSessionUser, getSuspension, type SessionUser } from "@/library/auth/session";

/**
 * Runs the body of a server action for the signed-in user and turns the outcome into an
 * `ActionResult`. Thrown errors never reach the browser as-is (Next hides their messages in
 * production), so every failure is returned as `{ success: false, message }` instead.
 */
export async function runAction<T>(handler: (user: SessionUser) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const user = await getSessionUser();
    if (!user) throw new AppError("Please sign in to continue.");
    // Every write goes through here, so this is what keeps "view as" read-only.
    if (user.viewedBy) throw new AppError("You are viewing this account. Nothing can be changed.");
    if (await getSuspension(user.id)) throw new AppError("Your account has been suspended.");
    return { success: true, data: await handler(user) };
  } catch (error) {
    return toFailure(error);
  }
}
