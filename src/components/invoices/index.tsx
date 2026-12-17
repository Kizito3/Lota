import Link from "next/link";
import { AlertTriangle, FileText, Search, Wallet } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import InvoiceStatusBadge from "./InvoiceStatusBadge";
import NewInvoiceDialog from "./NewInvoiceDialog";

interface Props {
  business: Business;
  data: InvoicePage;
  summary: InvoicesSummary;
  filters: { q: string; filter: string };
  openNew?: boolean;
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const TABS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "open", label: "Waiting for payment" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Cancelled" },
];

const Invoices = ({ business, data, summary, filters, openNew = false }: Props) => {
  const base = `/app/${business.slug}/invoices`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!(filters.q || filters.filter);

  const tabHref = (value: string) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (value) params.set("filter", value);
    const query = params.toString();
    return query ? `${base}?${query}` : base;
  };

  const paging = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) paging.set(key, value);

  const cards = [
    { label: "Waiting for payment", value: String(summary.openCount), icon: FileText },
    { label: "Customers still owe", value: money(summary.outstandingTotal), icon: Wallet },
    { label: summary.overdueCount === 1 ? "Overdue invoice" : "Overdue invoices", value: `${summary.overdueCount} · ${money(summary.overdueTotal)}`, icon: AlertTriangle },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Invoices</h1>
          <p className="text-muted-foreground">Bill customers, share the invoice, and track who has paid.</p>
        </div>
        <NewInvoiceDialog business={business} today={summary.today} initialOpen={openNew} />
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

      <nav aria-label="Filter invoices" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tabHref(tab.value)}
            aria-current={filters.filter === tab.value ? "page" : undefined}
            className={cn(buttonVariants({ variant: filters.filter === tab.value ? "default" : "outline" }), "h-10 rounded-full px-5")}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <form action={base} method="get" role="search" className="flex gap-3">
        {filters.filter ? <input type="hidden" name="filter" value={filters.filter} /> : null}
        <label className="relative block flex-1">
          <span className="sr-only">Search invoices</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Invoice number or customer" className={cn(fieldClass, "pl-9")} />
        </label>
        <Button type="submit" className="h-11 rounded-full px-5">
          Search
        </Button>
      </form>

      {data.invoices.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No invoices match" : "No invoices yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try a different search, or show all invoices." : "Create your first invoice to bill a customer."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.invoices.map((invoice) => (
            <li key={invoice.id}>
              <Link
                href={`${base}/${invoice.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary/60"
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium">{invoice.invoiceNumber}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {invoice.customerName} · issued {formatDate(invoice.issueDate)} · due {formatDate(invoice.dueDate)}
                  </span>
                </span>
                <InvoiceStatusBadge status={invoice.status} overdue={invoice.overdue} />
                <span className="grid w-28 text-right">
                  <span className="font-medium tabular-nums">{money(invoice.total)}</span>
                  {invoice.status === "partially_paid" ? (
                    <span className="text-xs text-muted-foreground">{money(invoice.amountPaid)} paid</span>
                  ) : null}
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

export default Invoices;
