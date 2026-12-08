export {};

declare global {
  /**
   * Figures the API returns as null are hidden from the caller's role
   * (financial figures for owners and managers, customers for selling roles).
   * Sales figures are revenue net of refunds, never profit.
   */
  interface DashboardSummary {
    salesToday: string | null;
    transactionsToday: number | null;
    salesThisMonth: string | null;
    outstandingDebts: string | null;
    customerCount: number | null;
    productCount: number;
    lowStockCount: number;
  }
}
