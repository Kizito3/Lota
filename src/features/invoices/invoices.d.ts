export {};

declare global {
  type InvoiceStatus = "draft" | "unpaid" | "partially_paid" | "paid" | "void";

  /** The filter on the invoice list. "open" means unpaid or part paid. */
  type InvoiceFilter = "open" | "overdue" | "paid" | "void";

  interface InvoiceListItem {
    id: string;
    invoiceNumber: string;
    customerId: string;
    customerName: string;
    status: InvoiceStatus;
    /** Calendar dates, "2026-12-17". */
    issueDate: string;
    dueDate: string;
    total: string;
    amountPaid: string;
    /** Still unpaid after the due date. */
    overdue: boolean;
  }

  interface GetInvoicesParams {
    businessId: string;
    q?: string;
    filter?: InvoiceFilter;
    page?: number;
  }

  interface InvoicePage {
    invoices: InvoiceListItem[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface InvoicesSummary {
    /** Today in Lagos, "2026-12-17". New invoices start on it. */
    today: string;
    openCount: number;
    /** What customers still owe on open invoices. */
    outstandingTotal: string;
    overdueCount: number;
    overdueTotal: string;
  }

  interface InvoiceLine {
    id: string;
    description: string;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
  }

  interface InvoicePaymentRecord {
    id: string;
    method: SalePaymentMethod | "paystack" | "flutterwave";
    methodLabel: string | null;
    amount: string;
    reference: string | null;
    createdAt: string;
  }

  /** An invoice with everything needed to show it, on screen, printed or on its shared link. */
  interface InvoiceDetail {
    id: string;
    invoiceNumber: string;
    status: InvoiceStatus;
    issueDate: string;
    dueDate: string;
    overdue: boolean;
    subtotal: string;
    discountAmount: string;
    taxAmount: string;
    total: string;
    amountPaid: string;
    notes: string | null;
    terms: string | null;
    shareToken: string;
    currency: string;
    business: {
      name: string;
      address: string;
      city: string | null;
      phone: string;
      email: string | null;
      logoUrl: string | null;
    };
    customer: {
      id: string;
      name: string;
      phone: string | null;
      email: string | null;
      address: string | null;
    };
    items: InvoiceLine[];
    payments: InvoicePaymentRecord[];
  }

  /** What the new-invoice screen needs, loaded each time it opens. */
  interface InvoiceFormData {
    products: PosProduct[];
    customers: CustomerOption[];
  }

  interface InvoiceItemInput {
    /** Set when the line was picked from the product list. */
    productId?: string;
    description: string;
    quantity: string;
    unitPrice: string;
  }

  interface InvoiceBody {
    customerId: string;
    items: InvoiceItemInput[];
    discount?: string;
    /** A percentage, "7.5" for 7.5%. */
    taxRate?: string;
    issueDate: string;
    dueDate: string;
    notes?: string;
    terms?: string;
  }

  interface CreateInvoiceParams {
    businessId: string;
    body: InvoiceBody;
  }

  interface RecordInvoicePaymentParams {
    businessId: string;
    invoiceId: string;
    method: SalePaymentMethod;
    amount: string;
    label?: string;
    reference?: string;
  }

  interface VoidInvoiceParams {
    businessId: string;
    invoiceId: string;
    reason: string;
  }
}
