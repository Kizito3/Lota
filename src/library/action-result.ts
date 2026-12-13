/** Thrown in the browser when a server action reports a failure. Carries the field errors, if any. */
export class ActionError extends Error {
  readonly errors?: ActionFieldError[];

  constructor(message: string, errors?: ActionFieldError[]) {
    super(message);
    this.name = "ActionError";
    this.errors = errors;
  }
}

/** Returns the data of a successful action, or throws an `ActionError` so React Query sees a failure. */
export function unwrapAction<T>(result: ActionResult<T>): T {
  if (!result.success) throw new ActionError(result.message, result.errors);
  return result.data;
}
