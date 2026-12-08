const PRODUCTS = [
  { name: "Indomie Chicken (carton)", left: "42 left", level: "w-[80%]", low: false },
  { name: "Dangote Sugar 500g", left: "18 left", level: "w-[45%]", low: false },
  { name: "Peak Milk 400g tin", left: "4 left", level: "w-[10%]", low: true },
  { name: "Milo 500g refill", left: "2 left", level: "w-[6%]", low: true },
];

/** Illustration: stock levels with low-stock items flagged. */
const StockVisual = () => {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-card p-5 text-left shadow-xl shadow-black/10">
      <p className="text-xs text-muted-foreground">Stock · Main branch</p>
      <ul className="mt-4 grid gap-4">
        {PRODUCTS.map((product) => (
          <li key={product.name} className="grid gap-1.5">
            <span className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate">{product.name}</span>
              <span
                className={`shrink-0 text-xs ${product.low ? "font-medium text-warning" : "text-muted-foreground"}`}
              >
                {product.left}
              </span>
            </span>
            <span className="h-1.5 rounded-full bg-secondary">
              <span
                className={`block h-full rounded-full ${product.low ? "bg-warning" : "bg-success"} ${product.level}`}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-5 rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
        2 products are below their reorder level
      </p>
    </div>
  );
};

export default StockVisual;
