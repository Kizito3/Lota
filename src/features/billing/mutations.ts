import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { cancelSubscription, startCheckout, verifyCheckout } from "./client-safe";

export const useStartCheckout = () => {
  return useMutation<CheckoutLink, ActionError, StartCheckoutParams>({
    mutationFn: startCheckout,
    onSuccess: ({ url }) => window.location.assign(url),
    onError: showActionError,
  });
};

export const useVerifyCheckout = () => {
  return useMutation<CheckoutResult, ActionError, VerifyCheckoutParams>({
    mutationFn: verifyCheckout,
    onError: showActionError,
  });
};

export const useCancelSubscription = () => {
  return useMutation<{ id: string }, ActionError, CancelSubscriptionParams>({
    mutationFn: cancelSubscription,
    onSuccess: () => showSuccess("Subscription cancelled. You keep access until the end of the period you paid for."),
    onError: showActionError,
  });
};
