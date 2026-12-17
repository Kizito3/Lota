import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays } from "@/library/date";
import { cn } from "@/library/utils";

interface Props {
  business: Pick<Business, "slug">;
  tab: ReportTab;
  /** The dates being shown. Left out for reports that describe today, such as stock and debts. */
  range?: ReportRange;
  children: ReactNode;
}

const TABS: { value: ReportTab; label: string }[] = [
  { value: "sales", label: "Sales" },
  { value: "profit", label: "Profit and loss" },
  { value: "stock", label: "Stock value" },
  { value: "debts", label: "Debts" },
];

/** The reports frame: heading, report tabs and the date range, around the chosen report. */
const Reports = ({ business, tab, range, children }: Props) => {
  const base = `/app/${business.slug}/reports`;
  const dated = tab === "sales" || tab === "profit";

  const presets = range
    ? [
        { label: "Today", from: range.today, to: range.today },
        { label: "Last 7 days", from: addDays(range.today, -6), to: range.today },
        { label: "Last 30 days", from: addDays(range.today, -29), to: range.today },
        { label: "This month", from: `${range.today.slice(0, 8)}01`, to: range.today },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Reports</h1>
        <p className="text-muted-foreground">See how the business is doing, from sales to profit, stock and debts.</p>
      </div>

      <nav aria-label="Reports" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Link
            key={item.value}
            href={`${base}?tab=${item.value}`}
            aria-current={tab === item.value ? "page" : undefined}
            className={cn(buttonVariants({ variant: tab === item.value ? "default" : "outline" }), "h-10 rounded-full px-5")}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {dated && range ? (
        <div className="grid gap-3">
          <ul className="flex flex-wrap gap-2" aria-label="Quick date ranges">
            {presets.map((preset) => (
              <li key={preset.label}>
                <Link
                  href={`${base}?tab=${tab}&from=${preset.from}&to=${preset.to}`}
                  className={cn(buttonVariants({ variant: "ghost" }), "h-9 rounded-full border px-4 text-sm")}
                >
                  {preset.label}
                </Link>
              </li>
            ))}
          </ul>
          <form action={base} method="get" className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value={tab} />
            <label className="grid gap-1 text-sm">
              From
              <Input type="date" name="from" defaultValue={range.from} max={range.today} className="h-11" />
            </label>
            <label className="grid gap-1 text-sm">
              To
              <Input type="date" name="to" defaultValue={range.to} max={range.today} className="h-11" />
            </label>
            <Button type="submit" className="h-11 rounded-full px-5">
              Show report
            </Button>
          </form>
        </div>
      ) : null}

      {children}
    </div>
  );
};

export default Reports;
