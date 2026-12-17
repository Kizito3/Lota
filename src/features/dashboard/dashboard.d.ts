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

declare global {
  /** The charts and lists under the headline figures. Parts a role may not see come back as null. */
  interface DashboardInsights {
    /** Today in Lagos, "2026-12-17". */
    today: string;
    /** The last 14 days, today last, including days with no sales. Owners and managers. */
    daily: { date: string; total: string; count: number }[] | null;
    salesLastMonth: string | null;
    /** Best sellers of the last 30 days. Owners and managers. */
    topProducts: { name: string; quantity: string; revenue: string }[] | null;
    /** Products at or below their low-stock level, emptiest first. */
    lowStock: { id: string; name: string; unit: string; quantity: string; threshold: string }[];
    /** The latest sales. Owners, managers and cashiers. */
    recentSales: { id: string; saleNumber: string; customerName: string | null; total: string; createdAt: string; voided: boolean }[] | null;
  }
}
