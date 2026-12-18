import { unwrapAction } from "@/library/action-result";
import { startViewAsAction, stopViewAsAction, suspendUserAction, unsuspendUserAction } from "./actions";

export async function suspendUser(params: SuspendUserParams) {
  return unwrapAction(await suspendUserAction(params));
}

export async function unsuspendUser(userId: string) {
  return unwrapAction(await unsuspendUserAction(userId));
}

export async function startViewingUser(userId: string) {
  return unwrapAction(await startViewAsAction(userId));
}

export async function stopViewingUser() {
  await stopViewAsAction();
}
