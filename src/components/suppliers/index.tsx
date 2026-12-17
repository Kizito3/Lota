import Link from "next/link";
import { HandCoins, Search, Truck } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import SupplierFormDialog from "./SupplierFormDialog";

interface Props {
  business: Business;
  data: SupplierPage;
  summary: SuppliersSummary;
  filters: { q: string; owing: boolean };
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const SuppliersList = ({ business, data, summary, filters }: Props) => {
  const base = `/app/${business.slug}/suppliers`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!filters.q || filters.owing;

  const paging = new URLSearchParams();
  if (filters.q) paging.set("q", filters.q);
  if (filters.owing) paging.set("owing", "1");

  const cards = [
    { label: "Suppliers", value: String(summary.supplierCount), icon: Truck },
    { label: "Suppliers you owe", value: String(summary.owingCount), icon: HandCoins },
    { label: "Total you owe", value: money(summary.totalOwed), icon: HandCoins },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Suppliers</h1>
          <p className="text-muted-foreground">Who you buy from, and what you still owe them.</p>
        </div>
        <SupplierFormDialog businessId={business.id} />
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

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        <Link href={base} aria-current={!filters.owing ? "page" : undefined} className={cn(buttonVariants({ variant: !filters.owing ? "default" : "outline" }), "h-10 rounded-full px-5")}>
          Everyone
        </Link>
        <Link href={`${base}?owing=1`} aria-current={filters.owing ? "page" : undefined} className={cn(buttonVariants({ variant: filters.owing ? "default" : "outline" }), "h-10 rounded-full px-5")}>
          You owe them
        </Link>
      </div>

      <form action={base} method="get" role="search" className="flex gap-3">
        {filters.owing ? <input type="hidden" name="owing" value="1" /> : null}
        <label className="relative block flex-1">
          <span className="sr-only">Search suppliers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Name, contact or phone number" className={cn(fieldClass, "pl-9")} />
        </label>
        <Button type="submit" className="h-11 rounded-full px-5">
          Search
        </Button>
      </form>

      {data.suppliers.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No suppliers match" : "No suppliers yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{filtered ? "Try a different search, or show everyone." : "Add the people you buy stock from."}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.suppliers.map((supplier) => (
            <li key={supplier.id}>
              <Link href={`${base}/${supplier.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary/60">
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate font-medium">{supplier.name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[supplier.contactName, supplier.phone].filter(Boolean).join(" · ") || "No contact saved"}
                    {supplier.lastOrderDate ? ` · last order ${formatDate(supplier.lastOrderDate)}` : ""}
                  </span>
                </span>
                {Number(supplier.outstandingBalance) > 0 ? (
                  <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">
                    You owe {money(supplier.outstandingBalance)}
                  </Badge>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default SuppliersList;
