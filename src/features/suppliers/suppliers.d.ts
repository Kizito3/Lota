export {};

declare global {
  interface SupplierOption {
    id: string;
    name: string;
  }

  interface SupplierBody {
    name: string;
    contactName?: string;
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
  }

  interface CreateSupplierParams {
    businessId: string;
    body: SupplierBody;
  }

  interface UpdateSupplierParams {
    businessId: string;
    supplierId: string;
    body: SupplierBody;
  }

  interface ArchiveSupplierParams {
    businessId: string;
    supplierId: string;
  }

  interface SupplierListItem {
    id: string;
    name: string;
    contactName: string | null;
    phone: string | null;
    /** What you owe them, as a decimal string. */
    outstandingBalance: string;
    lastOrderDate: string | null;
  }

  interface GetSuppliersParams {
    businessId: string;
    q?: string;
    /** Only suppliers you owe money, largest debt first. */
    owing?: boolean;
    page?: number;
  }

  interface SupplierPage {
    suppliers: SupplierListItem[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface SuppliersSummary {
    supplierCount: number;
    owingCount: number;
    totalOwed: string;
  }

  interface SupplierPurchase {
    id: string;
    poNumber: string;
    status: PurchaseStatus;
    orderDate: string;
    total: string;
    amountPaid: string;
  }

  interface SupplierPaymentRecord {
    id: string;
    amount: string;
    method: ExpenseMethod | "paystack" | "flutterwave";
    methodLabel: string | null;
    reference: string | null;
    poNumber: string | null;
    paidAt: string;
    recordedByName: string | null;
  }

  interface SupplierDetail {
    id: string;
    name: string;
    contactName: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    outstandingBalance: string;
    createdAt: string;
    purchases: SupplierPurchase[];
    payments: SupplierPaymentRecord[];
  }

  interface RecordSupplierPaymentParams {
    businessId: string;
    supplierId: string;
    method: SalePaymentMethod;
    amount: string;
    label?: string;
    reference?: string;
  }
}
