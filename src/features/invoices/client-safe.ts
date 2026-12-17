import { unwrapAction } from "@/library/action-result";
import { createInvoiceAction, loadInvoiceFormDataAction, recordInvoicePaymentAction, voidInvoiceAction } from "./actions";

/** Browser-side wrappers around the invoice server actions. A failed action throws an `ActionError`. */

export async function loadInvoiceFormData(businessId: string) {
  return unwrapAction(await loadInvoiceFormDataAction(businessId));
}

export async function createInvoice(params: CreateInvoiceParams) {
  return unwrapAction(await createInvoiceAction(params));
}

export async function recordInvoicePayment(params: RecordInvoicePaymentParams) {
  return unwrapAction(await recordInvoicePaymentAction(params));
}

export async function voidInvoice(params: VoidInvoiceParams) {
  return unwrapAction(await voidInvoiceAction(params));
}
