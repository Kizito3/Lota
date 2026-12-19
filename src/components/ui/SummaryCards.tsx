import type { LucideIcon } from "lucide-react";
import { phoneFigureSize } from "@/library/figure-size";
import { cn } from "@/library/utils";

interface Props {
  cards: { label: string; value: string; icon: LucideIcon; note?: string | null }[];
  /** How the cards sit on larger screens, such as `sm:grid-cols-3`. Phones always show two a row. */
  className: string;
}

/** The headline figures at the top of a page. With an odd number, the first takes a phone's full width. */
const SummaryCards = ({ cards, className }: Props) => {
  return (
    <dl className={cn("grid grid-cols-2 gap-3 max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2", className)}>
      {cards.map(({ label, value, icon: Icon, note }, index) => (
        <div key={label} className="flex min-w-0 flex-col items-start gap-2 rounded-2xl border bg-card p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                "font-medium tabular-nums [overflow-wrap:anywhere] sm:text-xl",
                index === 0 && cards.length % 2 === 1 ? "text-xl" : phoneFigureSize(value),
              )}
            >
              {value}
            </dd>
            {note ? <dd className="text-xs text-muted-foreground">{note}</dd> : null}
          </div>
        </div>
      ))}
    </dl>
  );
};

export default SummaryCards;
