import { unwrapAction } from "@/library/action-result";
import { cancelSubscriptionAction, startCheckoutAction, verifyCheckoutAction } from "./actions";

/** Browser-side wrappers around the billing server actions. A failed action throws an `ActionError`. */

export async function startCheckout(params: StartCheckoutParams) {
  return unwrapAction(await startCheckoutAction(params));
}

export async function verifyCheckout(params: VerifyCheckoutParams) {
  return unwrapAction(await verifyCheckoutAction(params));
}

export async function cancelSubscription(params: CancelSubscriptionParams) {
  return unwrapAction(await cancelSubscriptionAction(params));
}
