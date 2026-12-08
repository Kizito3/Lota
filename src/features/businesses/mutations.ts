import { useMutation } from "@tanstack/react-query";
import { HttpError } from "@/http/client";
import { showApiError, showSuccess } from "@/library/toast";
import { completeOnboarding, createBusiness, updateBusiness } from "./client-safe";

export const useCreateBusiness = () => {
  return useMutation<Business, HttpError, CreateBusinessBody>({
    mutationFn: createBusiness,
    onError: showApiError,
  });
};

export const useUpdateBusiness = () => {
  return useMutation<Business, HttpError, UpdateBusinessParams>({
    mutationFn: updateBusiness,
    onSuccess: () => showSuccess("Business settings saved"),
    onError: showApiError,
  });
};

export const useCompleteOnboarding = () => {
  return useMutation<Business, HttpError, string>({
    mutationFn: completeOnboarding,
    onError: showApiError,
  });
};
