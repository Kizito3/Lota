import { unwrapAction } from "@/library/action-result";
import { cancelPurchaseAction, createPurchaseAction, loadPurchaseFormDataAction, receivePurchaseAction } from "./actions";

/** Browser-side wrappers around the purchase server actions. A failed action throws an `ActionError`. */

export async function loadPurchaseFormData(businessId: string) {
  return unwrapAction(await loadPurchaseFormDataAction(businessId));
}

export async function createPurchase(params: CreatePurchaseParams) {
  return unwrapAction(await createPurchaseAction(params));
}

export async function receivePurchase(params: ReceivePurchaseParams) {
  return unwrapAction(await receivePurchaseAction(params));
}

export async function cancelPurchase(params: CancelPurchaseParams) {
  return unwrapAction(await cancelPurchaseAction(params));
}
