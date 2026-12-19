import Link from "next/link";
import { formatMoney, formatQuantity } from "@/library/money";
import Stat from "./Stat";

interface Props {
  report: StockReport;
  currency: string;
  businessSlug: string;
}

const StockSection = ({ report, currency, businessSlug }: Props) => {
  const money = (value: string) => formatMoney(value, currency);

  return (
    <section aria-label="Stock value report" className="grid grid-cols-1 gap-6">
      <p className="text-sm text-muted-foreground">
        What is on your shelves right now, across all branches. Only products whose stock you track are counted.
      </p>
      <dl className="grid grid-cols-2 gap-3 max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Stock at cost" value={money(report.costValue)} hint="What you paid for it" />
        <Stat label="Stock at selling price" value={money(report.retailValue)} hint="What it sells for" />
        <Stat label="Profit if all sold" value={money(report.potentialProfit)} negative={Number(report.potentialProfit) < 0} />
        <Stat label="Products tracked" value={report.productCount} />
        <Stat label="Running low" value={report.lowStockCount} />
        <Stat label="Out of stock" value={report.outOfStockCount} />
      </dl>

      <div className="grid grid-cols-1 content-start gap-3">
        <h2 className="font-display text-2xl">Where your money is tied up</h2>
        {report.items.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No stock yet. Add products and stock in{" "}
            <Link href={`/app/${businessSlug}/inventory`} className="underline underline-offset-4">
              Inventory
            </Link>
            .
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[30rem] text-sm">
              <caption className="sr-only">The 20 products holding the most stock value</caption>
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="p-3 font-normal">Product</th>
                  <th scope="col" className="p-3 text-right font-normal">In stock</th>
                  <th scope="col" className="p-3 text-right font-normal">At cost</th>
                  <th scope="col" className="p-3 text-right font-normal">At selling price</th>
                </tr>
              </thead>
              <tbody>
                {report.items.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <th scope="row" className="p-3 text-left font-normal">{item.name}</th>
                    <td className="p-3 text-right tabular-nums">
                      {formatQuantity(item.quantity)} {item.unit}
                    </td>
                    <td className="p-3 text-right tabular-nums">{money(item.costValue)}</td>
                    <td className="p-3 text-right tabular-nums">{money(item.retailValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export default StockSection;
