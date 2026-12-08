import { AlertTriangle, CalendarDays, HandCoins, Package, ReceiptText, Users } from "lucide-react";
import { formatCount, formatMoney } from "@/library/money";
import StatCard from "./StatCard";

interface Props {
  business: Business;
  summary: DashboardSummary;
}

const plural = (count: number, one: string, many: string) => `${formatCount(count)} ${count === 1 ? one : many}`;

const Dashboard = ({ business, summary }: Props) => {
  const money = (value: string) => formatMoney(value, business.currency);

  return (
    <div className="grid gap-8">
      <div className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{business.name}</h1>
        <p className="text-muted-foreground">
          Today at a glance. Sales figures are money taken in (revenue), not profit.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summary.salesToday !== null ? (
          <StatCard
            label="Sales today"
            value={money(summary.salesToday)}
            detail={plural(summary.transactionsToday ?? 0, "sale", "sales")}
            icon={ReceiptText}
          />
        ) : null}
        {summary.salesThisMonth !== null ? (
          <StatCard
            label="Sales this month"
            value={money(summary.salesThisMonth)}
            detail="Revenue after refunds"
            icon={CalendarDays}
          />
        ) : null}
        {summary.outstandingDebts !== null ? (
          <StatCard
            label="Customers owe you"
            value={money(summary.outstandingDebts)}
            detail="Unpaid balances on credit sales"
            icon={HandCoins}
          />
        ) : null}
        <StatCard
          label="Products"
          value={formatCount(summary.productCount)}
          detail="Active products in your catalogue"
          icon={Package}
        />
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
          <StatCard
            label="Customers"
            value={formatCount(summary.customerCount)}
            detail="Saved customers"
            icon={Users}
          />
        ) : null}
      </div>
    </div>
  );
};

export default Dashboard;
