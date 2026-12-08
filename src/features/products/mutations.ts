import { useMutation } from "@tanstack/react-query";
import { HttpError } from "@/http/client";
import { showApiError, showSuccess } from "@/library/toast";
import { createProduct } from "./client-safe";

export const useCreateProduct = () => {
  return useMutation<CreatedProduct, HttpError, CreateProductParams>({
    mutationFn: createProduct,
    onSuccess: (product) => showSuccess(`${product.name} added`),
    onError: showApiError,
  });
};
