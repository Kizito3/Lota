import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { createInvoice, recordInvoicePayment, voidInvoice } from "./client-safe";

type Saved = { id: string };

export const useCreateInvoice = () => {
  return useMutation<Saved, ActionError, CreateInvoiceParams>({
    mutationFn: createInvoice,
    onSuccess: () => showSuccess("Invoice created"),
    onError: showActionError,
  });
};

export const useRecordInvoicePayment = () => {
  return useMutation<Saved, ActionError, RecordInvoicePaymentParams>({
    mutationFn: recordInvoicePayment,
    onSuccess: () => showSuccess("Payment recorded"),
    onError: showActionError,
  });
};

export const useVoidInvoice = () => {
  return useMutation<Saved, ActionError, VoidInvoiceParams>({
    mutationFn: voidInvoice,
    onSuccess: () => showSuccess("Invoice cancelled"),
    onError: showActionError,
  });
};
