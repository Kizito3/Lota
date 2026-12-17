import { unwrapAction } from "@/library/action-result";
import {
  createExpenseAction,
  createExpenseCategoryAction,
  deleteExpenseAction,
  deleteExpenseCategoryAction,
  updateExpenseAction,
} from "./actions";

/** Browser-side wrappers around the expense server actions. A failed action throws an `ActionError`. */

export async function createExpense(params: CreateExpenseParams) {
  return unwrapAction(await createExpenseAction(params));
}

export async function updateExpense(params: UpdateExpenseParams) {
  return unwrapAction(await updateExpenseAction(params));
}

export async function deleteExpense(params: DeleteExpenseParams) {
  return unwrapAction(await deleteExpenseAction(params));
}

export async function createExpenseCategory(params: CreateExpenseCategoryParams) {
  return unwrapAction(await createExpenseCategoryAction(params));
}

export async function deleteExpenseCategory(params: DeleteExpenseCategoryParams) {
  return unwrapAction(await deleteExpenseCategoryAction(params));
}
