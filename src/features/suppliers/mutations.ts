import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { archiveSupplier, createSupplier, recordSupplierPayment, updateSupplier } from "./client-safe";

export const useCreateSupplier = () => {
  return useMutation<SupplierOption, ActionError, CreateSupplierParams>({
    mutationFn: createSupplier,
    onSuccess: (supplier) => showSuccess(`${supplier.name} added`),
    onError: showActionError,
  });
};

export const useUpdateSupplier = () => {
  return useMutation<SupplierOption, ActionError, UpdateSupplierParams>({
    mutationFn: updateSupplier,
    onSuccess: (supplier) => showSuccess(`${supplier.name} saved`),
    onError: showActionError,
  });
};

export const useArchiveSupplier = () => {
  return useMutation<{ id: string }, ActionError, ArchiveSupplierParams>({
    mutationFn: archiveSupplier,
    onSuccess: () => showSuccess("Supplier removed"),
    onError: showActionError,
  });
};

export const useRecordSupplierPayment = () => {
  return useMutation<{ id: string }, ActionError, RecordSupplierPaymentParams>({
    mutationFn: recordSupplierPayment,
    onSuccess: () => showSuccess("Payment recorded"),
    onError: showActionError,
  });
};
