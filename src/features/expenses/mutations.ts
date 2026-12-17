import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { createExpense, createExpenseCategory, deleteExpense, deleteExpenseCategory, updateExpense } from "./client-safe";

type Saved = { id: string };

export const useCreateExpense = () => {
  return useMutation<Saved, ActionError, CreateExpenseParams>({
    mutationFn: createExpense,
    onSuccess: () => showSuccess("Expense recorded"),
    onError: showActionError,
  });
};

export const useUpdateExpense = () => {
  return useMutation<Saved, ActionError, UpdateExpenseParams>({
    mutationFn: updateExpense,
    onSuccess: () => showSuccess("Expense saved"),
    onError: showActionError,
  });
};

export const useDeleteExpense = () => {
  return useMutation<Saved, ActionError, DeleteExpenseParams>({
    mutationFn: deleteExpense,
    onSuccess: () => showSuccess("Expense deleted"),
    onError: showActionError,
  });
};

export const useCreateExpenseCategory = () => {
  return useMutation<ExpenseCategory, ActionError, CreateExpenseCategoryParams>({
    mutationFn: createExpenseCategory,
    onSuccess: (category) => showSuccess(`${category.name} added`),
    onError: showActionError,
  });
};

export const useDeleteExpenseCategory = () => {
  return useMutation<Saved, ActionError, DeleteExpenseCategoryParams>({
    mutationFn: deleteExpenseCategory,
    onSuccess: () => showSuccess("Category deleted"),
    onError: showActionError,
  });
};
