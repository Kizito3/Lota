import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";

interface Props {
  days: { date: string; total: string; count: number }[];
  currency: string;
  /** What the bars show, e.g. "Sales each day". */
  title?: string;
}

/** Sales per day as bars. A hidden table gives screen readers the same figures. */
const DailyBars = ({ days, currency, title = "Sales each day" }: Props) => {
  const max = Math.max(...days.map((day) => Number(day.total)), 0);
  const first = days[0];
  const last = days[days.length - 1];

  return (
    <figure className="grid gap-3 rounded-2xl border bg-card p-4">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <div className="flex h-44 items-end gap-px" aria-hidden="true">
        {days.map((day) => (
          <div
            key={day.date}
            title={`${formatDate(day.date)}: ${formatMoney(day.total, currency)}`}
            className="min-w-px flex-1 rounded-t-sm bg-primary/80"
            style={{
              height:
                max > 0
                  ? `${Math.max((Number(day.total) / max) * 100, day.count > 0 ? 2 : 0)}%`
                  : "0%",
            }}
          />
        ))}
      </div>
      {first && last ? (
        <p
          className="flex justify-between text-xs text-muted-foreground"
          aria-hidden="true"
        >
          <span>{formatDate(first.date)}</span>
          <span>{formatDate(last.date)}</span>
        </p>
      ) : null}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Sales</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <th scope="row">{formatDate(day.date)}</th>
                <td>{day.count}</td>
                <td>{formatMoney(day.total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
};

export default DailyBars;
