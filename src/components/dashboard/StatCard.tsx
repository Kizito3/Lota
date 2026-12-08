import type { LucideIcon } from "lucide-react";
import { cn } from "@/library/utils";

interface Props {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: "default" | "warning";
}

const StatCard = ({ label, value, detail, icon: Icon, tone = "default" }: Props) => {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5" aria-label={label}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm text-muted-foreground">{label}</h2>
        <span
          aria-hidden="true"
          className={cn(
            "grid size-8 place-items-center rounded-lg",
            tone === "warning" ? "bg-warning/10 text-warning" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="text-3xl font-medium tracking-tight tabular-nums">{value}</p>
      <p className={cn("text-sm", tone === "warning" ? "text-warning" : "text-muted-foreground")}>
        {detail}
      </p>
    </section>
  );
};

export default StatCard;
