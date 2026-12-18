export {};

declare global {
  interface AccountProfile {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    marketingOptIn: boolean;
  }

  interface AccountBusiness {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    role: MemberRole;
    onboardingCompleted: boolean;
  }

  interface Account {
    profile: AccountProfile;
    businesses: AccountBusiness[];
  }
}
