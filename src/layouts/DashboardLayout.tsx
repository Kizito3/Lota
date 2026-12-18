import AssistantPanel from "@/components/assistant/AssistantPanel";
import PlanBanner from "@/components/billing/PlanBanner";
import Logo from "@/components/ui/Logo";
import ViewAsBanner from "@/components/admin/ViewAsBanner";
import BusinessSwitcher from "@/components/dashboard-shell/BusinessSwitcher";
import Breadcrumb from "@/components/dashboard-shell/Breadcrumb";
import MobileNav from "@/components/dashboard-shell/MobileNav";
import SidebarNav from "@/components/dashboard-shell/SidebarNav";
import UserMenu from "@/components/dashboard-shell/UserMenu";
import { cn } from "@/library/utils";

interface Props {
  business: Business;
  account: Account;
  /** Set while a super admin is looking at this account. */
  viewing?: { userId: string; email: string } | null;
  children: React.ReactNode;
}

const PLAN_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment due",
  cancelled: "Cancelled",
  expired: "Expired",
};

const DashboardLayout = ({ business, account, viewing, children }: Props) => {
  const current = { slug: business.slug, name: business.name, role: business.role };
  // Business plan only. The server checks again on every message.
  const hasAssistant = business.plan?.features.includes("ai_assistant") ?? false;

  return (
    <div className="app-shell min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)] print:block">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 bg-sidebar px-4 pb-4 pt-5 lg:flex print:hidden">
        <Logo href={`/app/${business.slug}/dashboard`} tone="onDark" className="px-2" />
        <BusinessSwitcher current={current} businesses={account.businesses} />
        <div className="-mx-1 no-scrollbar min-h-0 flex-1 overflow-y-auto px-1">
          <SidebarNav slug={business.slug} role={business.role} />
        </div>
        {business.plan ? (
          <div className="grid gap-2 rounded-[10px] bg-sidebar-raised p-3">
            <p className="text-[13px] font-semibold text-white">{business.plan.name} plan</p>
            <p className="w-fit rounded-md bg-sidebar-active px-2.5 py-1 text-[11px] font-semibold text-sidebar-active-foreground">
              {business.plan.writable ? PLAN_STATUS_LABELS[business.plan.status] : "Read-only"}
            </p>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-col">
        {viewing ? <ViewAsBanner userId={viewing.userId} email={viewing.email} /> : null}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-8 print:hidden">
          <MobileNav current={current} businesses={account.businesses} />
          <span className="truncate font-medium lg:hidden">{business.name}</span>
          <Breadcrumb slug={business.slug} />
          <div className="ml-auto flex items-center gap-3">
            {business.plan?.status === "trialing" && business.plan.writable ? (
              <span className="hidden rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground sm:inline-flex">
                {business.plan.name} · Free trial
              </span>
            ) : null}
            <UserMenu
              name={account.profile.fullName}
              email={account.profile.email}
              marketingOptIn={viewing ? undefined : account.profile.marketingOptIn}
            />
          </div>
        </header>
        {/* Room at the bottom so the floating assistant button never covers the last row. */}
        <main className={cn("flex-1 px-4 py-6 sm:px-8 lg:py-7", hasAssistant && "pb-24 lg:pb-24")}>
          <PlanBanner business={business} />
          {children}
        </main>
      </div>
      {hasAssistant ? <AssistantPanel key={business.id} businessId={business.id} /> : null}
    </div>
  );
};

export default DashboardLayout;
