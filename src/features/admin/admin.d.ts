export {};

declare global {
  interface GetAdminUsersParams {
    search?: string;
    page?: number;
  }

  interface AdminUserSummary {
    id: string;
    name: string;
    email: string;
    joinedAt: string | null;
    marketingOptIn: boolean;
    suspended: boolean;
    isAdmin: boolean;
    businesses: string[];
  }

  interface AdminUserPage {
    users: AdminUserSummary[];
    page: number;
    pageCount: number;
    total: number;
  }

  interface AdminUserBusiness {
    id: string;
    name: string;
    slug: string;
    role: MemberRole;
    onboardingCompleted: boolean;
    planName: string | null;
    planStatus: SubscriptionStatus | null;
  }

  interface AdminUserEvent {
    id: number;
    action: "suspend" | "unsuspend" | "view";
    detail: string | null;
    at: string;
    by: string | null;
  }

  interface AdminUserDetail {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    joinedAt: string | null;
    marketingOptIn: boolean;
    isAdmin: boolean;
    suspension: { reason: string; since: string } | null;
    businesses: AdminUserBusiness[];
    history: AdminUserEvent[];
  }

  interface MarketingContact {
    name: string;
    email: string;
    optedInAt: string;
  }

  interface SuspendUserParams {
    userId: string;
    reason: string;
  }
}
