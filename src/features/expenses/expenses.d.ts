export {};

declare global {
  type ExpenseMethod = "cash" | "bank_transfer" | "pos" | "other";

  interface ExpenseCategory {
    id: string;
    name: string;
  }

  interface ExpenseListItem {
    id: string;
    description: string;
    amount: string;
    method: ExpenseMethod;
    methodLabel: string | null;
    /** A calendar date, "2026-12-17". */
    expenseDate: string;
    categoryId: string;
    categoryName: string;
    recordedByName: string | null;
  }

  interface GetExpensesParams {
    businessId: string;
    q?: string;
    categoryId?: string;
    /** Calendar dates, "2026-12-01". */
    from?: string;
    to?: string;
    page?: number;
  }

  interface ExpensePage {
    expenses: ExpenseListItem[];
    page: number;
    pageCount: number;
    total: number;
    /** What the filtered expenses add up to, as a decimal string. */
    filteredTotal: string;
  }

  interface CategoryTotal {
    categoryId: string;
    name: string;
    total: string;
  }

  interface ExpensesSummary {
    /** Today's date in Lagos, "2026-12-17". The form starts on it. */
    today: string;
    todayTotal: string;
    monthTotal: string;
    monthCount: number;
    lastMonthTotal: string;
    /** This month, biggest first. */
    monthByCategory: CategoryTotal[];
  }

  interface ExpenseBody {
    categoryId: string;
    description: string;
    amount: string;
    method: ExpenseMethod;
    /** Required when the method is "other". */
    label?: string;
    date: string;
  }

  interface CreateExpenseParams {
    businessId: string;
    body: ExpenseBody;
  }

  interface UpdateExpenseParams {
    businessId: string;
    expenseId: string;
    body: ExpenseBody;
  }

  interface DeleteExpenseParams {
    businessId: string;
    expenseId: string;
  }

  interface CreateExpenseCategoryParams {
    businessId: string;
    name: string;
  }

  interface DeleteExpenseCategoryParams {
    businessId: string;
    categoryId: string;
  }
}
