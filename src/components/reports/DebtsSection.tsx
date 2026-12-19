import Link from "next/link";
import { formatMoney } from "@/library/money";
import Stat from "./Stat";

interface Props {
  report: DebtsReport;
  currency: string;
  businessSlug: string;
}

const DebtsSection = ({ report, currency, businessSlug }: Props) => {
  const money = (value: string) => formatMoney(value, currency);
  const base = `/app/${businessSlug}`;

  return (
    <section aria-label="Debts report" className="grid grid-cols-1 gap-6">
      <dl className="grid grid-cols-2 gap-3 max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2 sm:grid-cols-3">
        <Stat label="Customers owe you" value={money(report.customersOwingTotal)} hint={`${report.customersOwing.length} customer${report.customersOwing.length === 1 ? "" : "s"}`} />
        <Stat label="You owe suppliers" value={money(report.suppliersOwedTotal)} hint={`${report.suppliersOwed.length} supplier${report.suppliersOwed.length === 1 ? "" : "s"}`} />
        <Stat
          label="Overdue invoices"
          value={money(report.overdueInvoicesTotal)}
          hint={`${report.overdueInvoicesCount} invoice${report.overdueInvoicesCount === 1 ? "" : "s"} past due`}
          negative={report.overdueInvoicesCount > 0}
        />
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 content-start gap-3">
          <h2 className="font-display text-2xl">Customers who owe</h2>
          {report.customersOwing.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No customer owes you anything.</p>
          ) : (
            <ul className="grid gap-2">
              {report.customersOwing.map((customer) => (
                <li key={customer.id}>
                  <Link
                    href={`${base}/customers/${customer.id}`}
                    className="flex justify-between gap-4 rounded-2xl border bg-card p-4 text-sm transition-colors hover:bg-secondary/60"
                  >
                    <span className="grid">
                      <span className="font-medium">{customer.name}</span>
                      {customer.phone ? <span className="text-muted-foreground">{customer.phone}</span> : null}
                    </span>
                    <span className="font-medium tabular-nums">{money(customer.balance)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-1 content-start gap-3">
          <h2 className="font-display text-2xl">Suppliers you owe</h2>
          {report.suppliersOwed.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">You do not owe any supplier.</p>
          ) : (
            <ul className="grid gap-2">
              {report.suppliersOwed.map((supplier) => (
                <li key={supplier.id}>
                  <Link
                    href={`${base}/suppliers/${supplier.id}`}
                    className="flex justify-between gap-4 rounded-2xl border bg-card p-4 text-sm transition-colors hover:bg-secondary/60"
                  >
                    <span className="font-medium">{supplier.name}</span>
                    <span className="font-medium tabular-nums">{money(supplier.balance)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default DebtsSection;
