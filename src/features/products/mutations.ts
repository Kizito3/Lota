import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { createProduct } from "./client-safe";

export const useCreateProduct = () => {
  return useMutation<CreatedProduct, ActionError, CreateProductParams>({
    mutationFn: createProduct,
    onSuccess: (product) => showSuccess(`${product.name} added`),
    onError: showActionError,
  });
};
