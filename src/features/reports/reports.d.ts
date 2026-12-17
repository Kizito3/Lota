export {};

declare global {
  type ReportTab = "sales" | "profit" | "stock" | "debts";

  /** The dates a report covers, as Lagos calendar dates ("2026-12-17"). */
  interface ReportRange {
    from: string;
    to: string;
    today: string;
  }

  interface GetReportParams {
    businessId: string;
    /** Left out or invalid means the last 30 days. */
    from?: string;
    to?: string;
  }

  interface SalesReport {
    range: ReportRange;
    salesCount: number;
    revenue: string;
    averageSale: string;
    itemsSold: string;
    /** One entry per day in the range, including days with no sales. */
    daily: { date: string; total: string; count: number }[];
    topProducts: { name: string; quantity: string; revenue: string; profit: string }[];
    /** Money received in the range, by how it was paid. */
    received: { method: string; label: string | null; amount: string }[];
  }

  interface ProfitReport {
    range: ReportRange;
    revenue: string;
    costOfGoods: string;
    grossProfit: string;
    /** Gross profit as a percentage of revenue, "34.5". Null when there was no revenue. */
    grossMargin: string | null;
    expensesTotal: string;
    expensesByCategory: { category: string; amount: string }[];
    netProfit: string;
  }

  interface StockReport {
    productCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    costValue: string;
    retailValue: string;
    potentialProfit: string;
    /** The products holding the most money, largest first. */
    items: { id: string; name: string; unit: string; quantity: string; costValue: string; retailValue: string }[];
  }

  interface DebtsReport {
    today: string;
    customersOwingTotal: string;
    customersOwing: { id: string; name: string; phone: string | null; balance: string }[];
    suppliersOwedTotal: string;
    suppliersOwed: { id: string; name: string; balance: string }[];
    overdueInvoicesCount: number;
    overdueInvoicesTotal: string;
  }
}
