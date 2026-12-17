import { formatDate } from "@/library/date";
import { formatQuantity } from "@/library/money";

interface Props {
  movements: StockMovement[];
  unit: string;
}

const TYPE_LABELS: Record<StockMovementType, string> = {
  opening: "Opening stock",
  purchase: "Purchase",
  sale: "Sale",
  sale_reversal: "Sale reversed",
  adjustment_in: "Stock added",
  adjustment_out: "Stock removed",
  transfer_in: "Transfer in",
  transfer_out: "Transfer out",
};

/** The latest stock changes for a product, newest first. */
const MovementHistory = ({ movements, unit }: Props) => {
  return (
    <section className="grid gap-4 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="history-heading">
      <h2 id="history-heading" className="font-medium">
        Stock history
      </h2>
      {movements.length === 0 ? (
        <p className="text-sm text-muted-foreground">No stock changes yet.</p>
      ) : (
        <ul className="divide-y">
          {movements.map((movement) => {
            const change = Number(movement.quantityChange);
            return (
              <li key={movement.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{TYPE_LABELS[movement.type]}</p>
                  <p className="text-xs text-muted-foreground">
                    {[movement.reason, movement.createdByName, formatDate(movement.createdAt)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <p className="text-right text-sm tabular-nums">
                  <span className={change > 0 ? "font-medium text-primary" : "font-medium text-destructive"}>
                    {change > 0 ? "+" : ""}
                    {formatQuantity(change)}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    → {formatQuantity(movement.balanceAfter)} {unit}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default MovementHistory;
