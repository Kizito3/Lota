import Link from "next/link";
import { AlertTriangle, CalendarDays, HandCoins, Package, Plus, ShoppingCart, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatCount, formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import Insights from "./Insights";
import StatCard from "./StatCard";

interface Props {
  business: Business;
  summary: DashboardSummary;
  insights: DashboardInsights;
}

/** "12% more than last month". Null when last month had no sales to compare with. */
function monthChange(current: string, previous: string | null): string | null {
  const before = Number(previous);
  if (!previous || before <= 0) return null;
  const change = Math.round(((Number(current) - before) / before) * 100);
  if (change === 0) return "Same as last month";
  return `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than last month`;
}

const plural = (count: number, one: string, many: string) => `${formatCount(count)} ${count === 1 ? one : many}`;

const Dashboard = ({ business, summary, insights }: Props) => {
  const money = (value: string) => formatMoney(value, business.currency);
  const canSell = business.role !== "inventory_manager";

  return (
    <div className="grid grid-cols-1 gap-[18px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-[3px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Business overview</p>
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-[40px]">{business.name}</h1>
          <p className="text-sm text-muted-foreground">Sales figures show revenue, not profit.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-3 text-xs font-medium">
            <CalendarDays className="size-4" aria-hidden="true" />
            <time dateTime={insights.today}>{formatDate(insights.today)}</time>
          </span>
          {canSell ? (
            <Link href={`/app/${business.slug}/sales?new=1`} className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-3.5 text-xs font-semibold")}>
              <Plus className="size-4" aria-hidden="true" />
              New sale
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 max-lg:[&>:first-child:nth-last-child(odd)]:col-span-2 lg:grid-cols-3">
        {summary.salesToday !== null ? (
          <StatCard
            label="Sales today"
            value={money(summary.salesToday)}
            detail={plural(summary.transactionsToday ?? 0, "sale", "sales")}
            icon={ShoppingCart}
            highlight
          />
        ) : null}
        {summary.salesThisMonth !== null ? (
          <StatCard
            label="Sales this month"
            value={money(summary.salesThisMonth)}
            detail={monthChange(summary.salesThisMonth, insights.salesLastMonth) ?? "Revenue after refunds"}
            icon={CalendarDays}
          />
        ) : null}
        {summary.outstandingDebts !== null ? (
          <StatCard label="Customers owe you" value={money(summary.outstandingDebts)} detail="Unpaid balances on credit sales" icon={HandCoins} />
        ) : null}
        <StatCard label="Products" value={formatCount(summary.productCount)} detail="Active products in your catalogue" icon={Package} />
        <StatCard
          label="Low stock"
          value={formatCount(summary.lowStockCount)}
          detail={
            summary.lowStockCount > 0
              ? `${plural(summary.lowStockCount, "product needs", "products need")} restocking`
              : "Everything is above its low-stock level"
          }
          icon={AlertTriangle}
          tone={summary.lowStockCount > 0 ? "warning" : "default"}
        />
        {summary.customerCount !== null ? (
          <StatCard label="Customers" value={formatCount(summary.customerCount)} detail="Saved customers" icon={Users} />
        ) : null}
      </div>

      <Insights business={business} insights={insights} />
    </div>
  );
};

export default Dashboard;
