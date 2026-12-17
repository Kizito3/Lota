import Link from "next/link";
import { Boxes, Search, Truck, Wallet } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import NewPurchaseDialog from "./NewPurchaseDialog";
import StatusBadge from "./StatusBadge";

interface Props {
  business: Business;
  data: PurchasePage;
  summary: PurchasesSummary;
  owedToSuppliers: string;
  filters: { q: string; status: string };
  openNew?: boolean;
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const Purchases = ({ business, data, summary, owedToSuppliers, filters, openNew = false }: Props) => {
  const base = `/app/${business.slug}/purchases`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!(filters.q || filters.status);

  const paging = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) paging.set(key, value);

  const cards = [
    { label: "Orders waiting for delivery", value: String(summary.openCount), icon: Truck },
    { label: "Ordered this month", value: money(summary.monthTotal), icon: Boxes },
    { label: "You owe suppliers", value: money(owedToSuppliers), icon: Wallet },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Purchases</h1>
          <p className="text-muted-foreground">Stock you order from suppliers. Receiving an order adds it to your shelves.</p>
        </div>
        <NewPurchaseDialog business={business} initialOpen={openNew} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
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

      <form action={base} method="get" role="search" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
        <label className="relative block">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Order number or supplier" className={cn(fieldClass, "pl-9")} />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select name="status" defaultValue={filters.status} className={fieldClass}>
            <option value="">All orders</option>
            <option value="ordered">Ordered</option>
            <option value="partially_received">Part delivered</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <div className="flex gap-2">
          <Button type="submit" className="h-11 flex-1 rounded-full px-5">
            Filter
          </Button>
          {filtered ? (
            <Link href={base} className={cn(buttonVariants({ variant: "ghost" }), "h-11 rounded-full px-4")}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {data.purchases.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No orders match" : "No orders yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try a different search, or clear the filters." : "Place your first order to a supplier."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.purchases.map((purchase) => (
            <li key={purchase.id}>
              <Link
                href={`${base}/${purchase.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary/60"
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium">
                    {purchase.poNumber}
                    <span className="ml-2 font-normal text-muted-foreground">
                      {purchase.itemCount} {purchase.itemCount === 1 ? "product" : "products"}
                    </span>
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {purchase.supplierName} · {formatDate(purchase.orderDate)}
                    {purchase.expectedDate && (purchase.status === "ordered" || purchase.status === "partially_received")
                      ? ` · expected ${formatDate(purchase.expectedDate)}`
                      : ""}
                  </span>
                </span>
                <StatusBadge status={purchase.status} />
                <span className="w-28 text-right font-medium tabular-nums">{money(purchase.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default Purchases;
