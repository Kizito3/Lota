import type { ReactNode } from "react";
import { cn } from "@/library/utils";

interface Props {
  label: string;
  value: ReactNode;
  hint?: string;
  /** Colour the figure red when it is a loss or a debt. */
  negative?: boolean;
}

/** One figure on a report, with its label. Render several inside a `<dl>`. */
const Stat = ({ label, value, hint, negative = false }: Props) => {
  return (
    <div className="grid gap-1 rounded-2xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("text-2xl font-medium tabular-nums", negative && "text-destructive")}>{value}</dd>
      {hint ? <dd className="text-xs text-muted-foreground">{hint}</dd> : null}
    </div>
  );
};

export default Stat;
