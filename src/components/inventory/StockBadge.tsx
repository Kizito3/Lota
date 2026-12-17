import { Badge } from "@/components/ui/badge";
import { formatQuantity } from "@/library/money";

interface Props {
  product: Pick<ProductListItem, "trackStock" | "stockQuantity" | "lowStockThreshold" | "unit">;
}

/** How much is on hand, coloured by whether it is fine, running low or gone. */
const StockBadge = ({ product }: Props) => {
  if (!product.trackStock) {
    return <span className="text-sm text-muted-foreground">Not tracked</span>;
  }

  const quantity = Number(product.stockQuantity);
  const out = quantity <= 0;
  const low = !out && quantity <= Number(product.lowStockThreshold);

  return (
    <span className="flex items-center gap-2 text-sm">
      <span className="font-medium tabular-nums">
        {formatQuantity(quantity)} <span className="font-normal text-muted-foreground">{product.unit}</span>
      </span>
      {out ? (
        <Badge variant="destructive" className="rounded-full">
          Out of stock
        </Badge>
      ) : low ? (
        <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">
          Low
        </Badge>
      ) : null}
    </span>
  );
};

export default StockBadge;
