"use client";

import { useRef, useState } from "react";
import { Search } from "lucide-react";
import ProductThumb from "@/components/inventory/ProductThumb";
import { Input } from "@/components/ui/input";
import { formatMoney, formatQuantity } from "@/library/money";
import { cn } from "@/library/utils";

const MAX_SHOWN = 60;

interface Props {
  products: PosProduct[];
  currency: string;
  allowNegativeStock: boolean;
  /** Quantity of each product already in the cart, by product id. */
  inCart: Record<string, number>;
  onAdd: (product: PosProduct) => void;
}

/** Search, scan or tap a product to add it to the cart. */
const ProductPicker = ({ products, currency, allowNegativeStock, inCart, onAdd }: Props) => {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const term = query.trim().toLowerCase();
  const matches = term
    ? products.filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          product.sku?.toLowerCase().includes(term) ||
          product.barcode?.toLowerCase().includes(term),
      )
    : products;
  const shown = matches.slice(0, MAX_SHOWN);

  const unavailable = (product: PosProduct) =>
    product.trackStock && !allowNegativeStock && Number(product.stockQuantity) - (inCart[product.id] ?? 0) <= 0;

  // A barcode scanner types the code and presses Enter. An exact code adds that product; so does
  // pressing Enter when only one product matches the search.
  const submit = () => {
    if (!term) return;
    const exact = products.find((product) => product.barcode?.toLowerCase() === term || product.sku?.toLowerCase() === term);
    const target = exact ?? (matches.length === 1 ? matches[0] : undefined);
    if (target && !unavailable(target)) {
      onAdd(target);
      setQuery("");
      input.current?.focus();
    }
  };

  return (
    <section aria-labelledby="products-heading" className="grid content-start gap-4">
      <h2 id="products-heading" className="sr-only">
        Products
      </h2>
      <label className="relative block">
        <span className="sr-only">Search or scan a product</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          ref={input}
          type="search"
          value={query}
          autoFocus
          placeholder="Search by name, or scan a barcode"
          className="h-12 pl-9 text-base"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
        />
      </label>

      {products.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          You have no products yet. Add some in Inventory first.
        </p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing matches “{query.trim()}”.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {shown.map((product) => {
            const disabled = unavailable(product);
            const count = inCart[product.id] ?? 0;
            return (
              <li key={product.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAdd(product)}
                  className={cn(
                    "relative grid h-full w-full content-start gap-2 rounded-2xl border bg-card p-3 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
                    count > 0 && "border-primary",
                  )}
                >
                  <ProductThumb src={product.imageUrl} name="" className="size-full aspect-[4/3] rounded-xl" />
                  <span className="line-clamp-2 text-sm font-medium">{product.name}</span>
                  <span className="text-sm font-medium tabular-nums">{formatMoney(product.sellingPrice, currency)}</span>
                  <span className="text-xs text-muted-foreground">
                    {product.trackStock
                      ? disabled
                        ? "Out of stock"
                        : `${formatQuantity(product.stockQuantity)} ${product.unit} left`
                      : "Not tracked"}
                  </span>
                  {count > 0 ? (
                    <span className="absolute right-2 top-2 grid min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground">
                      {formatQuantity(count)}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {matches.length > MAX_SHOWN ? (
        <p className="text-center text-sm text-muted-foreground">
          Showing {MAX_SHOWN} of {matches.length}. Type more to narrow it down.
        </p>
      ) : null}
    </section>
  );
};

export default ProductPicker;
