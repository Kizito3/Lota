import { Badge } from "@/components/ui/badge";
import Logo from "@/components/ui/Logo";
import BusinessSwitcher from "@/components/dashboard-shell/BusinessSwitcher";
import MobileNav from "@/components/dashboard-shell/MobileNav";
import SidebarNav from "@/components/dashboard-shell/SidebarNav";
import UserMenu from "@/components/dashboard-shell/UserMenu";

interface Props {
  business: Business;
  account: Account;
  children: React.ReactNode;
}

const PLAN_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment due",
  cancelled: "Cancelled",
  expired: "Expired",
};

const DashboardLayout = ({ business, account, children }: Props) => {
  const current = { slug: business.slug, name: business.name, role: business.role };

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-background px-4 py-5 lg:flex">
        <Logo href={`/app/${business.slug}/dashboard`} className="px-2" />
        <BusinessSwitcher current={current} businesses={account.businesses} />
        <SidebarNav slug={business.slug} role={business.role} />
        {business.plan ? (
          <div className="mt-auto rounded-xl border bg-card p-3 text-sm">
            <p className="font-medium">{business.plan.name} plan</p>
            <p className="text-muted-foreground">{PLAN_STATUS_LABELS[business.plan.status]}</p>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <MobileNav current={current} businesses={account.businesses} />
          <span className="truncate font-medium lg:hidden">{business.name}</span>
          <div className="ml-auto flex items-center gap-3">
            {business.plan?.status === "trialing" ? (
              <Badge variant="secondary" className="hidden rounded-full sm:inline-flex">
                {business.plan.name} · Free trial
              </Badge>
            ) : null}
            <UserMenu name={account.profile.fullName} email={account.profile.email} />
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
