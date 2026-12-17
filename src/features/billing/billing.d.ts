export {};

declare global {
  interface PlanOption {
    code: string;
    name: string;
    priceMonthly: string;
    maxStaff: number;
    maxProducts: number | null;
    maxBranches: number | null;
    features: string[];
  }

  interface SubscriptionPayment {
    id: string;
    planName: string;
    amount: string;
    status: "pending" | "success" | "failed" | "abandoned";
    reference: string;
    paidAt: string | null;
    createdAt: string;
  }

  interface BillingOverview {
    plans: PlanOption[];
    payments: SubscriptionPayment[];
  }

  interface StartCheckoutParams {
    businessId: string;
    planCode: string;
  }

  interface CheckoutLink {
    url: string;
  }

  interface VerifyCheckoutParams {
    businessId: string;
    reference: string;
  }

  interface CheckoutResult {
    paid: boolean;
  }

  interface CancelSubscriptionParams {
    businessId: string;
  }

  /** The parts of Paystack's webhook and verify payloads that LOTA reads. */
  interface PaystackCustomer {
    id?: number;
    customer_code?: string;
  }

  interface PaystackChargeData {
    id: number;
    reference: string;
    status: string;
    amount: number;
    currency: string;
    paid_at?: string | null;
    customer?: PaystackCustomer;
    plan?: { plan_code?: string } | null;
    metadata?: { business_id?: string; plan_code?: string } | string | null;
  }

  interface PaystackSubscriptionData {
    subscription_code?: string;
    email_token?: string;
    status?: string;
    customer?: PaystackCustomer;
    plan?: { plan_code?: string } | null;
    subscription?: { subscription_code?: string } | null;
  }

  interface PaystackEvent {
    event: string;
    data: PaystackChargeData & PaystackSubscriptionData;
  }
}
