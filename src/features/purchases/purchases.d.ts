export {};

declare global {
  type PurchaseStatus = "draft" | "ordered" | "partially_received" | "received" | "cancelled";

  /** A product that can go on a purchase order. */
  interface PurchaseProduct {
    id: string;
    name: string;
    sku: string | null;
    unit: string;
    costPrice: string;
    stockQuantity: string;
  }

  /** Everything the new-purchase screen needs, loaded each time it opens. */
  interface PurchaseFormData {
    products: PurchaseProduct[];
    suppliers: SupplierOption[];
  }

  interface PurchaseItemInput {
    productId: string;
    quantity: string;
    unitCost: string;
  }

  interface PurchaseBody {
    supplierId: string;
    items: PurchaseItemInput[];
    /** "2026-12-24" */
    expectedDate?: string;
    notes?: string;
    /** The goods are already here: receive everything straight away. */
    receiveNow: boolean;
  }

  interface CreatePurchaseParams {
    businessId: string;
    body: PurchaseBody;
  }

  interface ReceivePurchaseParams {
    businessId: string;
    purchaseId: string;
    /** Leave out to receive everything still expected. */
    items?: { itemId: string; quantity: string }[];
  }

  interface CancelPurchaseParams {
    businessId: string;
    purchaseId: string;
  }

  interface PurchaseListItem {
    id: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    status: PurchaseStatus;
    orderDate: string;
    expectedDate: string | null;
    total: string;
    amountPaid: string;
    itemCount: number;
  }

  interface GetPurchasesParams {
    businessId: string;
    q?: string;
    status?: PurchaseStatus;
    page?: number;
  }

  interface PurchasePage {
    purchases: PurchaseListItem[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface PurchasesSummary {
    /** Ordered or partly delivered. */
    openCount: number;
    /** Ordered this month, not counting cancelled orders. */
    monthTotal: string;
    monthCount: number;
  }

  interface PurchaseItem {
    id: string;
    productId: string;
    productName: string;
    unit: string;
    quantityOrdered: string;
    quantityReceived: string;
    unitCost: string;
    lineTotal: string;
  }

  interface PurchaseDetail {
    id: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    supplierPhone: string | null;
    status: PurchaseStatus;
    orderDate: string;
    expectedDate: string | null;
    receivedAt: string | null;
    total: string;
    amountPaid: string;
    notes: string | null;
    createdByName: string | null;
    items: PurchaseItem[];
  }
}
