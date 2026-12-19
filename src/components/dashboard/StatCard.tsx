import type { LucideIcon } from "lucide-react";
import { phoneFigureSize } from "@/library/figure-size";
import { cn } from "@/library/utils";

interface Props {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: "default" | "warning";
  /** Tints the card, to draw the eye to the main figure. */
  highlight?: boolean;
}

const StatCard = ({ label, value, detail, icon: Icon, tone = "default", highlight = false }: Props) => {
  return (
    <section
      className={cn("flex min-w-0 flex-col gap-1.5 rounded-xl border p-3 sm:p-4", highlight ? "bg-highlight" : "bg-card")}
      aria-label={label}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold text-muted-foreground">{label}</h2>
        <span
          aria-hidden="true"
          className={cn(
            "grid size-7 place-items-center rounded-[7px]",
            tone === "warning" ? "bg-warning/10 text-warning" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className={cn("leading-7 font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-[28px] sm:leading-[38px]", phoneFigureSize(value))}>{value}</p>
      <p className={cn("text-xs", tone === "warning" ? "text-warning" : "text-muted-foreground")}>{detail}</p>
    </section>
  );
};

export default StatCard;
