import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { completeOnboarding, createBusiness, updateBusiness } from "./client-safe";

export const useCreateBusiness = () => {
  return useMutation<Business, ActionError, CreateBusinessBody>({
    mutationFn: createBusiness,
    onError: showActionError,
  });
};

export const useUpdateBusiness = () => {
  return useMutation<Business, ActionError, UpdateBusinessParams>({
    mutationFn: updateBusiness,
    onSuccess: () => showSuccess("Business settings saved"),
    onError: showActionError,
  });
};

export const useCompleteOnboarding = () => {
  return useMutation<Business, ActionError, string>({
    mutationFn: completeOnboarding,
    onError: showActionError,
  });
};
