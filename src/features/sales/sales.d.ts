export {};

declare global {
  /** A product as the sale screen needs it. Money and quantities are decimal strings. */
  interface PosProduct {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    unit: string;
    imageUrl: string | null;
    sellingPrice: string;
    trackStock: boolean;
    stockQuantity: string;
  }

  /** Everything the sale screen needs, loaded each time it opens so stock is current. */
  interface PosData {
    products: PosProduct[];
    customers: CustomerOption[];
  }

  type SalePaymentMethod = "cash" | "bank_transfer" | "pos" | "other";

  type SaleStatus = "completed" | "voided" | "refunded" | "partially_refunded";
  type SalePaymentStatus = "unpaid" | "partially_paid" | "paid";

  interface SaleItemInput {
    productId: string;
    quantity: string;
  }

  interface SalePaymentInput {
    method: SalePaymentMethod;
    amount: string;
    /** Required when the method is "other". */
    label?: string;
    reference?: string;
  }

  interface CreateSaleBody {
    customerId?: string;
    items: SaleItemInput[];
    /** Whatever the payments do not cover is credit, which needs a customer. */
    payments: SalePaymentInput[];
    discount?: string;
    notes?: string;
  }

  interface CreateSaleParams {
    businessId: string;
    body: CreateSaleBody;
  }

  interface CreatedSale {
    id: string;
    saleNumber: string;
    total: string;
  }

  interface SaleListItem {
    id: string;
    saleNumber: string;
    customerName: string | null;
    cashierName: string | null;
    total: string;
    amountPaid: string;
    status: SaleStatus;
    paymentStatus: SalePaymentStatus;
    itemCount: number;
    createdAt: string;
  }

  interface GetSalesParams {
    businessId: string;
    q?: string;
    status?: "completed" | "voided";
    /** Dates as YYYY-MM-DD, in Nigerian time. */
    from?: string;
    to?: string;
    page?: number;
  }

  interface SalePage {
    sales: SaleListItem[];
    page: number;
    pageCount: number;
    total: number;
  }

  /** Today's takings, in Nigerian time. Cashiers see only their own sales. */
  interface SalesSummary {
    todayCount: number;
    todayTotal: string;
    todayCollected: string;
    todayOnCredit: string;
  }

  interface SaleLine {
    id: string;
    productName: string;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
  }

  interface SalePayment {
    id: string;
    method: SalePaymentMethod | "paystack" | "flutterwave";
    methodLabel: string | null;
    amount: string;
    reference: string | null;
    createdAt: string;
  }

  interface SaleDetail {
    id: string;
    saleNumber: string;
    status: SaleStatus;
    paymentStatus: SalePaymentStatus;
    subtotal: string;
    discountAmount: string;
    total: string;
    amountPaid: string;
    notes: string | null;
    voidReason: string | null;
    voidedAt: string | null;
    createdAt: string;
    cashierName: string | null;
    customerId: string | null;
    customerName: string | null;
    customerPhone: string | null;
    items: SaleLine[];
    payments: SalePayment[];
  }

  interface VoidSaleParams {
    businessId: string;
    saleId: string;
    reason: string;
  }
}
