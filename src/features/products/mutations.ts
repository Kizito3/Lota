import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showError, showSuccess } from "@/library/toast";
import {
  adjustStock,
  archiveProduct,
  createCategory,
  createProduct,
  updateProduct,
  uploadProductImage,
} from "./client-safe";

export const useCreateProduct = () => {
  return useMutation<CreatedProduct, ActionError, CreateProductParams>({
    mutationFn: createProduct,
    onSuccess: (product) => showSuccess(`${product.name} added`),
    onError: showActionError,
  });
};

export const useUpdateProduct = () => {
  return useMutation<CreatedProduct, ActionError, UpdateProductParams>({
    mutationFn: updateProduct,
    onSuccess: (product) => showSuccess(`${product.name} saved`),
    onError: showActionError,
  });
};

export const useArchiveProduct = () => {
  return useMutation<{ id: string }, ActionError, ArchiveProductParams>({
    mutationFn: archiveProduct,
    onSuccess: () => showSuccess("Product removed"),
    onError: showActionError,
  });
};

export const useAdjustStock = () => {
  return useMutation<AdjustedStock, ActionError, AdjustStockParams>({
    mutationFn: adjustStock,
    onSuccess: () => showSuccess("Stock updated"),
    onError: showActionError,
  });
};

export const useCreateCategory = () => {
  return useMutation<ProductCategory, ActionError, CreateCategoryParams>({
    mutationFn: createCategory,
    onSuccess: (category) => showSuccess(`${category.name} added`),
    onError: showActionError,
  });
};

export const useUploadProductImage = () => {
  return useMutation<string, Error, { businessId: string; file: File }>({
    mutationFn: ({ businessId, file }) => uploadProductImage(businessId, file),
    onError: (error) => showError(error.message),
  });
};
