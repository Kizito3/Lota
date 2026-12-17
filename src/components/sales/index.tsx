import Link from "next/link";
import { Banknote, HandCoins, Receipt as ReceiptIcon, Search } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import NewSaleDialog from "./NewSaleDialog";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";

interface Props {
  business: Business;
  data: SalePage;
  summary: SalesSummary;
  filters: { q: string; status: string; from: string; to: string };
  /** Open the sale screen straight away. */
  openNew?: boolean;
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const PAYMENT_LABELS: Record<SalePaymentStatus, string> = {
  paid: "Paid",
  partially_paid: "Part paid",
  unpaid: "On credit",
};

const timeFormat = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const SalesHistory = ({ business, data, summary, filters, openNew = false }: Props) => {
  const base = `/app/${business.slug}/sales`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!(filters.q || filters.status || filters.from || filters.to);

  const paging = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) paging.set(key, value);

  const cards = [
    { label: "Sales today", value: String(summary.todayCount), icon: ReceiptIcon },
    { label: "Sold today", value: money(summary.todayTotal), icon: Banknote },
    { label: "Collected today", value: money(summary.todayCollected), icon: Banknote },
    { label: "Given on credit today", value: money(summary.todayOnCredit), icon: HandCoins },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Sales</h1>
          <p className="text-muted-foreground">
            {business.role === "cashier" ? "The sales you have made." : "Every sale, newest first."}
          </p>
        </div>
        <NewSaleDialog business={business} initialOpen={openNew} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-medium tabular-nums">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <form action={base} method="get" role="search" className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_10rem_10rem_10rem_auto]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search sales</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Receipt number or customer" className={cn(fieldClass, "pl-9")} />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select name="status" defaultValue={filters.status} className={fieldClass}>
            <option value="">All sales</option>
            <option value="completed">Completed</option>
            <option value="voided">Cancelled</option>
          </select>
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted-foreground">From</span>
          <input type="date" name="from" defaultValue={filters.from} className={fieldClass} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted-foreground">To</span>
          <input type="date" name="to" defaultValue={filters.to} className={fieldClass} />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit" className="h-11 flex-1 rounded-full px-5 lg:flex-none">
            Filter
          </Button>
          {filtered ? (
            <Link href={base} className={cn(buttonVariants({ variant: "ghost" }), "h-11 rounded-full px-4")}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {data.sales.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No sales match these filters" : "No sales yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try different dates, or clear the filters." : "Your first sale will show up here."}
          </p>
        </div>
      ) : (
        <>
          <p className="-mb-4 text-sm text-muted-foreground" aria-live="polite">
            {data.total} {data.total === 1 ? "sale" : "sales"}
          </p>
          <ul className="grid gap-3">
            {data.sales.map((sale) => (
              <li key={sale.id}>
                <Link
                  href={`${base}/${sale.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary/60"
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="font-medium">
                      {sale.saleNumber}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {sale.itemCount} {sale.itemCount === 1 ? "item" : "items"}
                      </span>
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {[sale.customerName ?? "Walk-in", sale.cashierName].filter(Boolean).join(" · ")} ·{" "}
                      {formatDate(sale.createdAt)}, {timeFormat.format(new Date(sale.createdAt))}
                    </span>
                  </span>
                  {sale.status === "voided" ? (
                    <Badge variant="destructive" className="rounded-full">Cancelled</Badge>
                  ) : sale.paymentStatus !== "paid" ? (
                    <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">
                      {PAYMENT_LABELS[sale.paymentStatus]}
                    </Badge>
                  ) : null}
                  <span className="w-28 text-right font-medium tabular-nums">{money(sale.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default SalesHistory;
