import { redirect } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import { getAccount } from "@/features/account/api";
import { getBusinessBySlug } from "@/features/businesses/api";

type Props = {
  children: React.ReactNode;
  params: Promise<{ businessSlug: string }>;
};

export default async function Layout({ children, params }: Props) {
  const { businessSlug } = await params;
  const [account, business] = await Promise.all([getAccount(), getBusinessBySlug(businessSlug)]);

  // Not a member of this business (or the slug is wrong): go to the user's own business.
  if (!business) redirect("/app");
  if (!business.onboardingCompleted && business.role === "owner") redirect("/onboarding");

  return (
    <DashboardLayout business={business} account={account}>
      {children}
    </DashboardLayout>
  );
}
