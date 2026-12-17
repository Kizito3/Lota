import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { archiveCustomer, createCustomer, recordCustomerPayment, updateCustomer } from "./client-safe";

export const useCreateCustomer = () => {
  return useMutation<CustomerOption, ActionError, CreateCustomerParams>({
    mutationFn: createCustomer,
    onSuccess: (customer) => showSuccess(`${customer.name} added`),
    onError: showActionError,
  });
};

export const useUpdateCustomer = () => {
  return useMutation<CustomerOption, ActionError, UpdateCustomerParams>({
    mutationFn: updateCustomer,
    onSuccess: (customer) => showSuccess(`${customer.name} saved`),
    onError: showActionError,
  });
};

export const useArchiveCustomer = () => {
  return useMutation<{ id: string }, ActionError, ArchiveCustomerParams>({
    mutationFn: archiveCustomer,
    onSuccess: () => showSuccess("Customer removed"),
    onError: showActionError,
  });
};

export const useRecordCustomerPayment = () => {
  return useMutation<RecordedCustomerPayment, ActionError, RecordCustomerPaymentParams>({
    mutationFn: recordCustomerPayment,
    onSuccess: () => showSuccess("Payment recorded"),
    onError: showActionError,
  });
};
