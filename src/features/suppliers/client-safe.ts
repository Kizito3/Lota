import { unwrapAction } from "@/library/action-result";
import { archiveSupplierAction, createSupplierAction, recordSupplierPaymentAction, updateSupplierAction } from "./actions";

/** Browser-side wrappers around the supplier server actions. A failed action throws an `ActionError`. */

export async function createSupplier(params: CreateSupplierParams) {
  return unwrapAction(await createSupplierAction(params));
}

export async function updateSupplier(params: UpdateSupplierParams) {
  return unwrapAction(await updateSupplierAction(params));
}

export async function archiveSupplier(params: ArchiveSupplierParams) {
  return unwrapAction(await archiveSupplierAction(params));
}

export async function recordSupplierPayment(params: RecordSupplierPaymentParams) {
  return unwrapAction(await recordSupplierPaymentAction(params));
}
