import { phoneFigureSize } from "@/library/figure-size";
import { cn } from "@/library/utils";

interface Props {
  label: string;
  value: string | number;
  hint?: string;
  /** Colour the figure red when it is a loss or a debt. */
  negative?: boolean;
}

/** One figure on a report, with its label. Render several inside a `<dl>`. */
const Stat = ({ label, value, hint, negative = false }: Props) => {
  return (
    <div className="grid min-w-0 content-start gap-1 rounded-2xl border bg-card p-3 sm:p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("font-medium tabular-nums [overflow-wrap:anywhere] sm:text-2xl", phoneFigureSize(String(value)), negative && "text-destructive")}>{value}</dd>
      {hint ? <dd className="text-xs text-muted-foreground">{hint}</dd> : null}
    </div>
  );
};

export default Stat;
