export {};

declare global {
  /** A customer as offered when choosing who a sale is for. */
  interface CustomerOption {
    id: string;
    name: string;
    phone: string | null;
    /** What they owe, as a decimal string. */
    outstandingBalance: string;
  }

  interface CreateCustomerBody {
    name: string;
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
  }

  interface CreateCustomerParams {
    businessId: string;
    body: CreateCustomerBody;
  }

  type UpdateCustomerBody = CreateCustomerBody;

  interface UpdateCustomerParams {
    businessId: string;
    customerId: string;
    body: UpdateCustomerBody;
  }

  interface ArchiveCustomerParams {
    businessId: string;
    customerId: string;
  }

  /** A row in the customer list. */
  interface CustomerListItem {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    totalSpent: string;
    outstandingBalance: string;
    lastPurchaseAt: string | null;
  }

  interface GetCustomersParams {
    businessId: string;
    q?: string;
    /** Only customers who owe money, largest debt first. */
    owing?: boolean;
    page?: number;
  }

  interface CustomerPage {
    customers: CustomerListItem[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface CustomersSummary {
    customerCount: number;
    owingCount: number;
    /** Everything owed by all customers, as a decimal string. */
    totalOwed: string;
  }

  interface CustomerSale {
    id: string;
    saleNumber: string;
    total: string;
    amountPaid: string;
    status: SaleStatus;
    paymentStatus: SalePaymentStatus;
    createdAt: string;
  }

  interface CustomerPaymentRecord {
    id: string;
    amount: string;
    method: SalePaymentMethod | "paystack" | "flutterwave";
    methodLabel: string | null;
    reference: string | null;
    notes: string | null;
    receivedByName: string | null;
    createdAt: string;
  }

  interface CustomerDetail {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    totalSpent: string;
    outstandingBalance: string;
    createdAt: string;
    /** The latest sales, newest first. */
    sales: CustomerSale[];
    /** The latest debt payments, newest first. */
    payments: CustomerPaymentRecord[];
  }

  interface RecordCustomerPaymentParams {
    businessId: string;
    customerId: string;
    method: SalePaymentMethod;
    amount: string;
    /** Required when the method is "other". */
    label?: string;
    reference?: string;
    notes?: string;
  }

  interface RecordedCustomerPayment {
    id: string;
    outstandingBalance: string;
  }
}
