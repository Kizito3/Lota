"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreatePurchase } from "@/features/purchases/mutations";
import { formatKobo, formatQuantity, fromKobo, lineKobo, toKobo } from "@/library/money";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency">;
  products: PurchaseProduct[];
  suppliers: SupplierOption[];
}

interface Line {
  productId: string;
  quantity: string;
  unitCost: string;
}

const ZERO = BigInt(0);

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const validQuantity = (value: string) => /^\d{1,9}(\.\d{1,3})?$/.test(value.trim()) && Number(value) > 0;

/** The order form: supplier, products with quantity and cost, and whether the goods are already here. */
const PurchaseForm = ({ business, products, suppliers }: Props) => {
  const router = useRouter();
  const create = useCreatePurchase();
  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState("");
  const [expected, setExpected] = useState("");
  const [notes, setNotes] = useState("");
  const [receiveNow, setReceiveNow] = useState(false);

  const byId = new Map(products.map((product) => [product.id, product]));
  const term = search.trim().toLowerCase();
  const matches = term
    ? products
        .filter((product) => !lines.some((line) => line.productId === product.id))
        .filter((product) => product.name.toLowerCase().includes(term) || (product.sku ?? "").toLowerCase().includes(term))
        .slice(0, 8)
    : [];

  const priced = lines.map((line) => {
    const cost = toKobo(line.unitCost);
    const quantityOk = validQuantity(line.quantity);
    return { line, cost, quantityOk, total: cost !== null && quantityOk ? lineKobo(cost, line.quantity.trim()) : ZERO };
  });
  const total = priced.reduce((sum, item) => sum + item.total, ZERO);

  let problem: string | null = null;
  if (!supplierId) problem = "Choose a supplier.";
  else if (lines.length === 0) problem = "Add at least one product.";
  else if (priced.some((item) => !item.quantityOk)) problem = "Check the quantities.";
  else if (priced.some((item) => item.cost === null)) problem = "Check the costs.";

  const change = (productId: string, patch: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.productId === productId ? { ...line, ...patch } : line)));

  const submit = () => {
    if (problem) return;
    create.mutate(
      {
        businessId: business.id,
        body: {
          supplierId,
          items: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity.trim(),
            unitCost: fromKobo(toKobo(line.unitCost) ?? ZERO),
          })),
          expectedDate: expected || undefined,
          notes: notes.trim() || undefined,
          receiveNow,
        },
      },
      { onSuccess: (order) => router.push(`/app/${business.slug}/purchases/${order.id}`) },
    );
  };

  return (
    <div className="grid gap-6">
      <FormField id="po-supplier" label="Supplier">
        <select id="po-supplier" value={supplierId} className={selectClass} onChange={(event) => setSupplierId(event.target.value)}>
          <option value="">Choose a supplier</option>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </select>
        {suppliers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You have no suppliers yet.{" "}
            <Link href={`/app/${business.slug}/suppliers`} className="underline">
              Add one first
            </Link>
            .
          </p>
        ) : null}
      </FormField>

      <div className="grid gap-2">
        <label htmlFor="po-search" className="text-sm font-medium">
          Add a product
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="po-search"
            type="search"
            autoComplete="off"
            placeholder="Search by name or SKU"
            value={search}
            className="h-11 pl-9"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {term ? (
          matches.length > 0 ? (
            <ul className="grid gap-1 rounded-xl border p-1" aria-label="Matching products">
              {matches.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-secondary"
                    onClick={() => {
                      setLines((current) => [...current, { productId: product.id, quantity: "1", unitCost: String(Number(product.costPrice)) }]);
                      setSearch("");
                    }}
                  >
                    <span className="min-w-0 truncate">{product.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatQuantity(product.stockQuantity)} {product.unit} in stock
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No product matches. Add it in Inventory first.</p>
          )
        ) : null}
      </div>

      {lines.length > 0 ? (
        <ul className="grid gap-3" aria-label="Products on this order">
          {priced.map(({ line, cost, quantityOk, total: lineTotal }) => {
            const product = byId.get(line.productId);
            if (!product) return null;
            return (
              <li key={line.productId} className="grid gap-3 rounded-2xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{product.name}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-mr-2 -mt-2 size-9"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => setLines((current) => current.filter((item) => item.productId !== line.productId))}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <FormField id={`qty-${line.productId}`} label={`Quantity (${product.unit})`} error={quantityOk ? undefined : "Enter a quantity."}>
                    <Input
                      id={`qty-${line.productId}`}
                      inputMode="decimal"
                      value={line.quantity}
                      aria-invalid={!quantityOk}
                      aria-describedby={`qty-${line.productId}-message`}
                      className="h-11"
                      onChange={(event) => change(line.productId, { quantity: event.target.value })}
                    />
                  </FormField>
                  <FormField id={`cost-${line.productId}`} label="Cost each" error={cost === null ? "Enter a cost." : undefined}>
                    <Input
                      id={`cost-${line.productId}`}
                      inputMode="decimal"
                      value={line.unitCost}
                      aria-invalid={cost === null}
                      aria-describedby={`cost-${line.productId}-message`}
                      className="h-11"
                      onChange={(event) => change(line.productId, { unitCost: event.target.value })}
                    />
                  </FormField>
                </div>
                <p className="text-right text-sm text-muted-foreground">
                  Line total <span className="font-medium text-foreground tabular-nums">{formatKobo(lineTotal, business.currency)}</span>
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}

      <FormField id="po-expected" label="Expected delivery" optional>
        <Input id="po-expected" type="date" value={expected} className="h-11" onChange={(event) => setExpected(event.target.value)} />
      </FormField>
      <FormField id="po-notes" label="Notes" optional>
        <Textarea id="po-notes" rows={2} value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} />
      </FormField>

      <label className="flex items-start gap-3 rounded-xl border p-4 text-sm">
        <input type="checkbox" checked={receiveNow} className="mt-0.5 size-4" onChange={(event) => setReceiveNow(event.target.checked)} />
        <span>
          <span className="font-medium">The goods are already here</span>
          <span className="block text-muted-foreground">Adds everything to your stock now and records that you owe the supplier.</span>
        </span>
      </label>

      <div className="grid gap-3 border-t pt-4">
        <p className="flex items-baseline justify-between text-lg font-medium">
          <span>Order total</span>
          <span className="tabular-nums">{formatKobo(total, business.currency)}</span>
        </p>
        {problem && lines.length > 0 ? (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        ) : null}
        <Button type="button" className="h-12 rounded-full text-base" disabled={!!problem || create.isPending} onClick={submit}>
          {create.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {receiveNow ? "Record purchase and add stock" : "Place order"}
        </Button>
      </div>
    </div>
  );
};

export default PurchaseForm;
