import type { LucideIcon } from "lucide-react";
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
      className={cn("flex flex-col gap-1.5 rounded-xl border p-4", highlight ? "bg-highlight" : "bg-card")}
      aria-label={label}
    >
      <div className="flex items-center justify-between gap-3">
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
      <p className="font-semibold text-[28px] leading-[38px] tabular-nums">{value}</p>
      <p className={cn("text-xs", tone === "warning" ? "text-warning" : "text-muted-foreground")}>{detail}</p>
    </section>
  );
};

export default StatCard;
