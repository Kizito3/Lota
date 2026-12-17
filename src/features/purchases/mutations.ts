import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { cancelPurchase, createPurchase, receivePurchase } from "./client-safe";

type Saved = { id: string };

export const useCreatePurchase = () => {
  return useMutation<Saved, ActionError, CreatePurchaseParams>({
    mutationFn: createPurchase,
    onSuccess: (_, variables) => showSuccess(variables.body.receiveNow ? "Purchase recorded and stock updated" : "Order placed"),
    onError: showActionError,
  });
};

export const useReceivePurchase = () => {
  return useMutation<Saved, ActionError, ReceivePurchaseParams>({
    mutationFn: receivePurchase,
    onSuccess: () => showSuccess("Stock received"),
    onError: showActionError,
  });
};

export const useCancelPurchase = () => {
  return useMutation<Saved, ActionError, CancelPurchaseParams>({
    mutationFn: cancelPurchase,
    onSuccess: () => showSuccess("Order cancelled"),
    onError: showActionError,
  });
};
