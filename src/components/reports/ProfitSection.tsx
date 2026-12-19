import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import Stat from "./Stat";

interface Props {
  report: ProfitReport;
  currency: string;
}

const ProfitSection = ({ report, currency }: Props) => {
  const money = (value: string) => formatMoney(value, currency);
  const loss = Number(report.netProfit) < 0;

  return (
    <section aria-label="Profit and loss report" className="grid grid-cols-1 gap-6">
      <p className="text-sm text-muted-foreground">
        {formatDate(report.range.from)} to {formatDate(report.range.to)}. Profit uses what each item cost when it was sold.
      </p>
      <dl className="grid grid-cols-2 gap-3 max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total sold" value={money(report.revenue)} />
        <Stat label="Cost of goods sold" value={money(report.costOfGoods)} />
        <Stat
          label="Gross profit"
          value={money(report.grossProfit)}
          hint={report.grossMargin ? `${report.grossMargin}% of sales` : undefined}
          negative={Number(report.grossProfit) < 0}
        />
        <Stat label="Expenses" value={money(report.expensesTotal)} />
      </dl>

      <div className={`rounded-2xl border p-6 ${loss ? "border-destructive/40" : "bg-accent/40"}`}>
        <p className="text-sm text-muted-foreground">{loss ? "Net loss" : "Net profit"}</p>
        <p className={`font-display text-4xl tracking-tight tabular-nums ${loss ? "text-destructive" : ""}`}>{money(report.netProfit)}</p>
        <p className="mt-1 text-sm text-muted-foreground">Gross profit minus expenses.</p>
      </div>

      <div className="grid grid-cols-1 content-start gap-3">
        <h2 className="font-display text-2xl">Where the money went</h2>
        {report.expensesByCategory.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No expenses in these dates.</p>
        ) : (
          <ul className="grid gap-2">
            {report.expensesByCategory.map((entry) => (
              <li key={entry.category} className="flex justify-between gap-4 rounded-2xl border bg-card p-4 text-sm">
                <span>{entry.category}</span>
                <span className="font-medium tabular-nums">{money(entry.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default ProfitSection;
