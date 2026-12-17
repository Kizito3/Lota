import { unwrapAction } from "@/library/action-result";
import { createSaleAction, loadPosDataAction, voidSaleAction } from "./actions";

/** Browser-side wrappers around the sales server actions. A failed action throws an `ActionError`. */

export async function createSale(params: CreateSaleParams) {
  return unwrapAction(await createSaleAction(params));
}

export async function voidSale(params: VoidSaleParams) {
  return unwrapAction(await voidSaleAction(params));
}

export async function loadPosData(businessId: string) {
  return unwrapAction(await loadPosDataAction(businessId));
}
