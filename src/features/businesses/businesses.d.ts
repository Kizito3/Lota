export {};

declare global {
  type MemberRole = "owner" | "manager" | "cashier" | "inventory_manager";

  type BusinessCategory =
    | "supermarket"
    | "fashion"
    | "electronics"
    | "cosmetics"
    | "wholesale"
    | "general_retail"
    | "other";

  type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";

  interface BusinessPlan {
    code: string;
    name: string;
    status: SubscriptionStatus;
    maxBranches: number | null;
    maxProducts: number | null;
    maxCustomers: number | null;
    maxStaff: number;
    features: string[];
    /** False once the trial or subscription has lapsed: the business can look but not add records. */
    writable: boolean;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    billingInterval: BillingInterval;
  }

  interface Business {
    id: string;
    name: string;
    slug: string;
    category: BusinessCategory;
    logoUrl: string | null;
    phone: string;
    email: string | null;
    address: string;
    city: string | null;
    state: string | null;
    currency: string;
    allowNegativeStock: boolean;
    onboardingCompleted: boolean;
    createdAt: string;
    role: MemberRole;
    plan: BusinessPlan | null;
  }

  interface CreateBusinessBody {
    name: string;
    category: BusinessCategory;
    phone: string;
    address: string;
    city?: string;
    state?: string;
    currency: string;
    email?: string;
  }

  interface UpdateBusinessBody {
    name?: string;
    category?: BusinessCategory;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    email?: string;
    allowNegativeStock?: boolean;
  }

  interface UpdateBusinessParams {
    businessId: string;
    body: UpdateBusinessBody;
  }
}
