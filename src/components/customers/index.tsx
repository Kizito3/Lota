import Link from "next/link";
import { HandCoins, Search, Users } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import CustomerFormDialog from "./CustomerFormDialog";

interface Props {
  business: Business;
  data: CustomerPage;
  summary: CustomersSummary;
  filters: { q: string; owing: boolean };
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const CustomersList = ({ business, data, summary, filters }: Props) => {
  const base = `/app/${business.slug}/customers`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!filters.q || filters.owing;
  const limit = business.plan?.maxCustomers ?? null;
  const atLimit = limit !== null && summary.customerCount >= limit;

  const paging = new URLSearchParams();
  if (filters.q) paging.set("q", filters.q);
  if (filters.owing) paging.set("owing", "1");

  const cards = [
    { label: "Customers", value: limit === null ? String(summary.customerCount) : `${summary.customerCount} of ${limit}`, icon: Users },
    { label: "Customers who owe", value: String(summary.owingCount), icon: HandCoins },
    { label: "Total owed to you", value: money(summary.totalOwed), icon: HandCoins },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Customers</h1>
          <p className="text-muted-foreground">Who you sell to, and who still owes you.</p>
        </div>
        <CustomerFormDialog businessId={business.id} />
      </div>

      {atLimit ? (
        <p role="status" className="rounded-xl border border-gold/60 bg-gold/15 p-4 text-sm">
          You have reached the {limit} customers your {business.plan?.name} plan allows.{" "}
          {business.role === "owner" ? (
            <Link href={`/app/${business.slug}/billing`} className="font-medium underline underline-offset-4">
              Upgrade to add more
            </Link>
          ) : (
            "Ask the owner to upgrade to add more."
          )}
        </p>
      ) : null}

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
        <Link
          href={base}
          aria-current={!filters.owing ? "page" : undefined}
          className={cn(buttonVariants({ variant: !filters.owing ? "default" : "outline" }), "h-10 rounded-full px-5")}
        >
          Everyone
        </Link>
        <Link
          href={`${base}?owing=1`}
          aria-current={filters.owing ? "page" : undefined}
          className={cn(buttonVariants({ variant: filters.owing ? "default" : "outline" }), "h-10 rounded-full px-5")}
        >
          Owing money
        </Link>
      </div>

      <form action={base} method="get" role="search" className="flex gap-3">
        {filters.owing ? <input type="hidden" name="owing" value="1" /> : null}
        <label className="relative block flex-1">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Name or phone number" className={cn(fieldClass, "pl-9")} />
        </label>
        <Button type="submit" className="h-11 rounded-full px-5">
          Search
        </Button>
      </form>

      {data.customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">
            {filtered ? "No customers match" : "No customers yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try a different search, or show everyone." : "Add one here, or while making a sale."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.customers.map((customer) => (
            <li key={customer.id}>
              <Link
                href={`${base}/${customer.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary/60"
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate font-medium">{customer.name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {customer.phone ?? "No phone number"}
                    {customer.lastPurchaseAt ? ` · last bought ${formatDate(customer.lastPurchaseAt)}` : ""}
                  </span>
                </span>
                {Number(customer.outstandingBalance) > 0 ? (
                  <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">
                    Owes {money(customer.outstandingBalance)}
                  </Badge>
                ) : null}
                <span className="hidden w-32 text-right text-sm text-muted-foreground sm:block">
                  Spent <span className="font-medium text-foreground tabular-nums">{money(customer.totalSpent)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default CustomersList;
