import Link from "next/link";
import { AlertTriangle, Boxes, Plus, Search, Wallet, XCircle } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import ProductThumb from "./ProductThumb";
import StockBadge from "./StockBadge";

interface Props {
  business: Business;
  data: ProductPage;
  summary: InventorySummary;
  categories: ProductCategory[];
  filters: { q: string; categoryId: string; stock: string };
}

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const Inventory = ({ business, data, summary, categories, filters }: Props) => {
  const canEdit = business.role !== "cashier";
  const base = `/app/${business.slug}/inventory`;
  const filtered = !!(filters.q || filters.categoryId || filters.stock);

  const paging = new URLSearchParams();
  if (filters.q) paging.set("q", filters.q);
  if (filters.categoryId) paging.set("category", filters.categoryId);
  if (filters.stock) paging.set("stock", filters.stock);

  const cards = [
    { label: "Products", value: String(summary.productCount), icon: Boxes },
    { label: "Running low", value: String(summary.lowStockCount), icon: AlertTriangle },
    { label: "Out of stock", value: String(summary.outOfStockCount), icon: XCircle },
    ...(canEdit ? [{ label: "Stock value (at cost)", value: formatMoney(summary.stockValue, business.currency, 0), icon: Wallet }] : []),
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Inventory</h1>
          <p className="text-muted-foreground">What you sell, and how much of it you have left.</p>
        </div>
        {canEdit ? (
          <Link href={`${base}/new`} className={cn(buttonVariants(), "h-11 rounded-full px-5")}>
            <Plus aria-hidden="true" />
            Add product
          </Link>
        ) : null}
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-medium tabular-nums">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <form action={base} method="get" role="search" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
        <label className="relative block">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search by name, SKU or barcode"
            className={cn(selectClass, "pl-9")}
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={filters.categoryId} className={selectClass}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Stock level</span>
          <select name="stock" defaultValue={filters.stock} className={selectClass}>
            <option value="">Any stock level</option>
            <option value="low">Running low</option>
            <option value="out">Out of stock</option>
          </select>
        </label>
        <div className="flex gap-2">
          <Button type="submit" className="h-11 flex-1 rounded-full px-5 sm:flex-none">
            Filter
          </Button>
          {filtered ? (
            <Link href={base} className={cn(buttonVariants({ variant: "ghost" }), "h-11 rounded-full px-4")}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {data.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No products match these filters" : "No products yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered
              ? "Try a different search, or clear the filters."
              : canEdit
                ? "Add your first product to start tracking stock."
                : "Ask the owner or an inventory manager to add products."}
          </p>
        </div>
      ) : (
        <>
          <p className="-mb-4 text-sm text-muted-foreground" aria-live="polite">
            {data.total} {data.total === 1 ? "product" : "products"}
          </p>
          <ul className="grid gap-3">
            {data.products.map((product) => {
              const row = (
                <>
                  <ProductThumb src={product.imageUrl} name="" />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate font-medium">{product.name}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {[product.categoryName, product.sku].filter(Boolean).join(" · ") || "No category"}
                    </span>
                  </span>
                  <span className="hidden text-right sm:block">
                    <span className="block font-medium tabular-nums">{formatMoney(product.sellingPrice, business.currency)}</span>
                    {canEdit ? (
                      <span className="block text-xs text-muted-foreground">
                        Cost {formatMoney(product.costPrice, business.currency)}
                      </span>
                    ) : null}
                  </span>
                  <span className="w-full sm:w-52 sm:justify-end">
                    <span className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="font-medium tabular-nums sm:hidden">
                        {formatMoney(product.sellingPrice, business.currency)}
                      </span>
                      <StockBadge product={product} />
                    </span>
                  </span>
                </>
              );
              const className = "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4";

              return (
                <li key={product.id}>
                  {canEdit ? (
                    <Link href={`${base}/${product.id}`} className={cn(className, "transition-colors hover:bg-secondary/60")}>
                      {row}
                    </Link>
                  ) : (
                    <div className={className}>{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default Inventory;
