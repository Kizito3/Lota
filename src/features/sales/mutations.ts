import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { createSale, voidSale } from "./client-safe";

export const useCreateSale = () => {
  return useMutation<CreatedSale, ActionError, CreateSaleParams>({
    mutationFn: createSale,
    onSuccess: (sale) => showSuccess(`Sale ${sale.saleNumber} recorded`),
    onError: showActionError,
  });
};

export const useVoidSale = () => {
  return useMutation<{ id: string }, ActionError, VoidSaleParams>({
    mutationFn: voidSale,
    onSuccess: () => showSuccess("Sale cancelled"),
    onError: showActionError,
  });
};
