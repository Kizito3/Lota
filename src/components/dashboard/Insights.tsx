import Link from "next/link";
import { ArrowRight, Check, Package, TriangleAlert } from "lucide-react";
import { formatDate } from "@/library/date";
import { formatMoney, formatQuantity } from "@/library/money";
import { cn } from "@/library/utils";
import SalesChart from "./SalesChart";

interface Props {
  business: Pick<Business, "slug" | "currency">;
  insights: DashboardInsights;
}

const card = "rounded-xl border bg-card";

/** "4–17 December 2026", or "28 November – 17 December 2026" when the days span two months. */
function rangeLabel(first: string, last: string): string {
  const [, firstMonth, firstDay] = first.split("-").map(Number);
  const [, lastMonth] = last.split("-").map(Number);
  const end = formatDate(last);
  if (firstMonth === lastMonth) return `${firstDay}–${end}`;
  return `${formatDate(first).replace(/ \d{4}$/, "")} – ${end}`;
}

/** The sales chart, best sellers, low-stock list and latest sales under the dashboard figures. */
const Insights = ({ business, insights }: Props) => {
  const money = (value: string) => formatMoney(value, business.currency);
  const base = `/app/${business.slug}`;
  const { daily, topProducts, lowStock, recentSales } = insights;

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className={cn("grid grid-cols-1 items-start gap-3", daily && "lg:grid-cols-[minmax(0,1fr)_18.75rem]")}>
        {daily ? (
          <section aria-labelledby="sales-performance" className={cn(card, "grid gap-3 p-[17px]")}>
            <div className="flex items-center justify-between gap-3">
              <div className="grid gap-0.5">
                <h2 id="sales-performance" className="text-[17px] font-semibold">
                  Sales performance
                </h2>
                <p className="text-xs text-muted-foreground">Revenue · {rangeLabel(daily[0].date, daily[daily.length - 1].date)}</p>
              </div>
              <span className="rounded-md bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Last {daily.length} days</span>
            </div>
            <SalesChart days={daily} currency={business.currency} />
          </section>
        ) : null}

        <div className="grid grid-cols-1 gap-3">
          {topProducts ? (
            <section aria-labelledby="best-sellers" className={cn(card, "grid gap-2 p-4")}>
              <div className="flex items-center justify-between">
                <h2 id="best-sellers" className="text-[15px] font-semibold">
                  Best sellers
                </h2>
                <Package className="size-4 text-primary" aria-hidden="true" />
              </div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
              {topProducts.length === 0 ? (
                <p className="rounded-[7px] bg-surface p-2.5 text-[11px] text-muted-foreground">No sales yet.</p>
              ) : (
                <ol className="grid gap-1.5">
                  {topProducts.map((product, index) => (
                    <li key={product.name} className="flex items-center gap-2 rounded-[7px] bg-surface p-2.5">
                      <span className="rounded-md bg-accent px-2 py-1 text-[11px] font-semibold tabular-nums text-accent-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-xs font-semibold">{product.name}</span>
                        <span className="text-[11px] text-muted-foreground">{formatQuantity(product.quantity)} sold</span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums">{money(product.revenue)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ) : null}

          <section aria-labelledby="low-stock" className={cn(card, "grid gap-2 p-4", !daily && "lg:max-w-md")}>
            <div className="flex items-center justify-between">
              <h2 id="low-stock" className="text-[15px] font-semibold">
                Running low
              </h2>
              {lowStock.length === 0 ? (
                <Check className="size-4 text-primary" aria-hidden="true" />
              ) : (
                <TriangleAlert className="size-4 text-warning" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs text-muted-foreground">Inventory status</p>
            {lowStock.length === 0 ? (
              <p className="rounded-[7px] bg-surface p-2.5 text-[11px] font-medium text-primary">All products are above their low-stock level.</p>
            ) : (
              <ul className="grid gap-1.5">
                {lowStock.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`${base}/inventory/${product.id}`}
                      className="flex items-center justify-between gap-3 rounded-[7px] bg-surface p-2.5 text-xs transition-colors hover:bg-accent"
                    >
                      <span className="truncate font-semibold">{product.name}</span>
                      <span className={cn("shrink-0 tabular-nums", Number(product.quantity) <= 0 ? "text-destructive" : "text-warning")}>
                        {Number(product.quantity) <= 0 ? "Out of stock" : `${formatQuantity(product.quantity)} ${product.unit} left`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {recentSales ? (
        <section aria-labelledby="recent-sales" className={cn(card, "overflow-hidden")}>
          <div className="flex items-center justify-between p-3.5">
            <h2 id="recent-sales" className="text-[17px] font-semibold">
              Latest sales
            </h2>
            <Link href={`${base}/sales`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
              All sales
              <ArrowRight className="size-[15px]" aria-hidden="true" />
            </Link>
          </div>
          {recentSales.length === 0 ? (
            <p className="border-t p-6 text-center text-sm text-muted-foreground">No sales yet. Your first sale will show here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-xs">
                <caption className="sr-only">Latest sales</caption>
                <thead>
                  <tr className="bg-surface text-left text-[11px] text-muted-foreground">
                    <th scope="col" className="px-3.5 py-2 font-semibold">Sale ID</th>
                    <th scope="col" className="px-3.5 py-2 font-semibold">Customer</th>
                    <th scope="col" className="px-3.5 py-2 font-semibold">Date</th>
                    <th scope="col" className="px-3.5 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((sale) => (
                    <tr key={sale.id} className="h-[43px] border-t first:border-t-0">
                      <th scope="row" className="px-3.5 text-left font-semibold">
                        <Link href={`${base}/sales/${sale.id}`} className="hover:underline">
                          {sale.saleNumber}
                        </Link>
                      </th>
                      <td className="px-3.5">{sale.customerName ?? "Walk-in customer"}</td>
                      <td className="px-3.5 text-muted-foreground">{formatDate(sale.createdAt)}</td>
                      <td className={cn("px-3.5 text-right font-semibold tabular-nums", sale.voided && "text-muted-foreground line-through")}>
                        {money(sale.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
};

export default Insights;
