import { formatDate } from "@/library/date";
import { formatMoney, formatQuantity } from "@/library/money";
import DailyBars from "@/components/ui/DailyBars";
import Stat from "./Stat";

interface Props {
  report: SalesReport;
  currency: string;
}

const METHODS: Record<string, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  pos: "POS",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  other: "Other",
};

const SalesSection = ({ report, currency }: Props) => {
  const money = (value: string) => formatMoney(value, currency);

  return (
    <section aria-label="Sales report" className="grid grid-cols-1 gap-6">
      <p className="text-sm text-muted-foreground">
        {formatDate(report.range.from)} to {formatDate(report.range.to)}. Cancelled sales are left out.
      </p>
      <dl className="grid grid-cols-2 gap-3 max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sales made" value={report.salesCount} />
        <Stat label="Total sold" value={money(report.revenue)} />
        <Stat label="Average sale" value={money(report.averageSale)} />
        <Stat label="Items sold" value={formatQuantity(report.itemsSold)} />
      </dl>

      <DailyBars days={report.daily} currency={currency} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 content-start gap-3">
          <h2 className="font-display text-2xl">Best sellers</h2>
          {report.topProducts.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No sales in these dates.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border">
              <table className="w-full min-w-[28rem] text-sm">
                <caption className="sr-only">Top 10 products by sales</caption>
                <thead className="text-left text-muted-foreground">
                  <tr className="border-b">
                    <th scope="col" className="p-3 font-normal">Product</th>
                    <th scope="col" className="p-3 text-right font-normal">Sold</th>
                    <th scope="col" className="p-3 text-right font-normal">Sales</th>
                    <th scope="col" className="p-3 text-right font-normal">Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {report.topProducts.map((product) => (
                    <tr key={product.name} className="border-b last:border-0">
                      <th scope="row" className="p-3 text-left font-normal">{product.name}</th>
                      <td className="p-3 text-right tabular-nums">{formatQuantity(product.quantity)}</td>
                      <td className="p-3 text-right tabular-nums">{money(product.revenue)}</td>
                      <td className="p-3 text-right tabular-nums">{money(product.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 content-start gap-3">
          <h2 className="font-display text-2xl">Money received</h2>
          {report.received.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No payments in these dates.</p>
          ) : (
            <ul className="grid gap-2">
              {report.received.map((entry) => (
                <li key={`${entry.method}-${entry.label ?? ""}`} className="flex justify-between gap-4 rounded-2xl border bg-card p-4 text-sm">
                  <span>{entry.method === "other" && entry.label ? entry.label : (METHODS[entry.method] ?? entry.method)}</span>
                  <span className="font-medium tabular-nums">{money(entry.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default SalesSection;
