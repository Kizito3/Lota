export {};

declare global {
  type PlanFeature =
    | "sales"
    | "inventory"
    | "customers"
    | "basic_reports"
    | "expenses"
    | "suppliers"
    | "invoices"
    | "advanced_reports"
    | "customer_debts"
    | "multi_branch"
    | "advanced_analytics"
    | "employee_reports"
    | "priority_support";

  /** A subscription plan. `priceMonthly` is a decimal string in NGN; null limits mean unlimited. */
  interface Plan {
    code: string;
    name: string;
    priceMonthly: string;
    maxBranches: number | null;
    maxProducts: number | null;
    maxStaff: number;
    features: PlanFeature[];
  }
}
