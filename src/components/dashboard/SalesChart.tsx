import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";

interface Props {
  days: { date: string; total: string; count: number }[];
  currency: string;
}

const PLOT_HEIGHT = 105;

/** 12000 -> "₦12k", 1500000 -> "₦1.5m". */
function compact(value: number): string {
  if (value >= 1_000_000) return `₦${+(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1_000) return `₦${+(value / 1_000).toFixed(1)}k`;
  return `₦${value}`;
}

/** A top value for the axis that splits into three even steps: 60000 stays 60000, 47000 becomes 60000. */
function niceTop(max: number): number {
  if (max <= 0) return 3;
  const raw = max / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((candidate) => candidate >= raw) ?? raw;
  return step * 3;
}

/** Bar chart of sales per day with a money scale, gridlines and the best day labelled. */
const SalesChart = ({ days, currency }: Props) => {
  const max = Math.max(...days.map((day) => Number(day.total)), 0);
  const top = niceTop(max);
  const ticks = [top, (top / 3) * 2, top / 3, 0];
  const best = max > 0 ? days.findIndex((day) => Number(day.total) === max) : -1;
  const labelAt = [0, 3, 6, 9, days.length - 1].filter((index, position, all) => index < days.length && all.indexOf(index) === position);

  return (
    <div className="grid gap-1">
      <div className="flex">
        <div className="relative w-11 shrink-0" style={{ height: PLOT_HEIGHT + 24 }} aria-hidden="true">
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className="absolute left-0 text-[11px] text-muted-foreground"
              style={{ top: 24 + (PLOT_HEIGHT * index) / 3 - 8 }}
            >
              {compact(tick)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height: PLOT_HEIGHT + 24 }} aria-hidden="true">
          {ticks.map((tick, index) => (
            <div key={tick} className="absolute inset-x-0 h-px bg-border" style={{ top: 24 + (PLOT_HEIGHT * index) / 3 }} />
          ))}
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-[5%] px-[1%]" style={{ height: PLOT_HEIGHT + 24 }}>
            {days.map((day, index) => {
              const height = (Number(day.total) / top) * PLOT_HEIGHT;
              return (
                <div key={day.date} className="relative flex h-full min-w-0 flex-1 items-end justify-center">
                  {index === best ? (
                    <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-primary" style={{ bottom: height + 6 }}>
                      {formatMoney(day.total, currency, 0)}
                    </span>
                  ) : null}
                  <div
                    title={`${formatDate(day.date)}: ${formatMoney(day.total, currency)}`}
                    className="w-full max-w-[26px] rounded-t bg-primary"
                    style={{ height: Number(day.total) > 0 ? Math.max(height, 3) : 0 }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ml-11 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
        {labelAt.map((index) => (
          <span key={days[index].date}>{shortDate(days[index].date)}</span>
        ))}
      </div>
      <div className="sr-only">
        <table>
          <caption>Sales, last {days.length} days</caption>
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
    </div>
  );
};

/** "2026-12-04" -> "4 Dec". */
function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1]}`;
}

export default SalesChart;
