import { unwrapAction } from "@/library/action-result";
import {
  archiveCustomerAction,
  createCustomerAction,
  recordCustomerPaymentAction,
  updateCustomerAction,
} from "./actions";

/** Browser-side wrappers around the customer server actions. A failed action throws an `ActionError`. */

export async function createCustomer(params: CreateCustomerParams) {
  return unwrapAction(await createCustomerAction(params));
}

export async function updateCustomer(params: UpdateCustomerParams) {
  return unwrapAction(await updateCustomerAction(params));
}

export async function archiveCustomer(params: ArchiveCustomerParams) {
  return unwrapAction(await archiveCustomerAction(params));
}

export async function recordCustomerPayment(params: RecordCustomerPaymentParams) {
  return unwrapAction(await recordCustomerPaymentAction(params));
}
