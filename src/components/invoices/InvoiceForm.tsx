"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import CustomerPicker from "@/components/ui/CustomerPicker";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateInvoice } from "@/features/invoices/mutations";
import { addDays } from "@/library/date";
import { formatKobo, fromKobo, lineKobo, percentKobo, toKobo } from "@/library/money";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency">;
  products: PosProduct[];
  customers: CustomerOption[];
  /** Today in Lagos, "2026-12-17". */
  today: string;
}

interface Line {
  key: number;
  productId?: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

const ZERO = BigInt(0);
let nextKey = 1;

const validQuantity = (value: string) => /^\d{1,9}(\.\d{1,3})?$/.test(value.trim()) && Number(value) > 0;

/** The invoice form: customer, line items, discount and tax, dates and terms. */
const InvoiceForm = ({ business, products, customers: initialCustomers, today }: Props) => {
  const router = useRouter();
  const create = useCreateInvoice();
  const [customers, setCustomers] = useState(initialCustomers);
  const [customer, setCustomer] = useState<CustomerOption | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState("");
  const [discount, setDiscount] = useState("");
  const [taxRate, setTaxRate] = useState("");
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(addDays(today, 14));
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");

  const term = search.trim().toLowerCase();
  const matches = term
    ? products
        .filter((product) => product.name.toLowerCase().includes(term) || (product.sku ?? "").toLowerCase().includes(term))
        .slice(0, 8)
    : [];

  const priced = lines.map((line) => {
    const price = toKobo(line.unitPrice);
    const quantityOk = validQuantity(line.quantity);
    return { line, price, quantityOk, total: price !== null && quantityOk ? lineKobo(price, line.quantity.trim()) : ZERO };
  });
  const subtotal = priced.reduce((sum, item) => sum + item.total, ZERO);
  const discountKobo = discount.trim() === "" ? ZERO : toKobo(discount);
  const discountOk = discountKobo !== null && discountKobo <= subtotal;
  const base = discountOk && discountKobo !== null ? subtotal - discountKobo : subtotal;
  const taxKobo = taxRate.trim() === "" ? ZERO : percentKobo(base, taxRate);
  const total = base + (taxKobo ?? ZERO);

  let problem: string | null = null;
  if (!customer) problem = "Choose a customer.";
  else if (lines.length === 0) problem = "Add at least one item.";
  else if (lines.some((line) => !line.description.trim())) problem = "Describe each item.";
  else if (priced.some((item) => !item.quantityOk)) problem = "Check the quantities.";
  else if (priced.some((item) => item.price === null)) problem = "Check the prices.";
  else if (!discountOk) problem = "The discount cannot be more than the total.";
  else if (taxKobo === null) problem = "Enter the tax rate as a percentage, e.g. 7.5.";
  else if (total <= ZERO) problem = "The invoice total must be more than zero.";
  else if (!issueDate || !dueDate) problem = "Choose the dates.";
  else if (issueDate > today) problem = "The issue date cannot be in the future.";
  else if (dueDate < issueDate) problem = "The due date cannot be before the issue date.";

  const change = (key: number, patch: Partial<Line>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const submit = () => {
    if (problem || !customer) return;
    create.mutate(
      {
        businessId: business.id,
        body: {
          customerId: customer.id,
          items: lines.map((line) => ({
            productId: line.productId,
            description: line.description.trim(),
            quantity: line.quantity.trim(),
            unitPrice: fromKobo(toKobo(line.unitPrice) ?? ZERO),
          })),
          discount: discountKobo && discountKobo > ZERO ? fromKobo(discountKobo) : undefined,
          taxRate: taxRate.trim() || undefined,
          issueDate,
          dueDate,
          notes: notes.trim() || undefined,
          terms: terms.trim() || undefined,
        },
      },
      { onSuccess: (invoice) => router.push(`/app/${business.slug}/invoices/${invoice.id}`) },
    );
  };

  return (
    <div className="grid gap-6">
      <CustomerPicker
        businessId={business.id}
        currency={business.currency}
        customers={customers}
        selected={customer}
        optional={false}
        onSelect={setCustomer}
        onAdded={(added) => setCustomers((current) => [...current, added].sort((a, b) => a.name.localeCompare(b.name)))}
      />

      <div className="grid gap-2">
        <label htmlFor="invoice-search" className="text-sm font-medium">
          Add a product
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="invoice-search"
            type="search"
            autoComplete="off"
            placeholder="Search your products, or add a custom line below"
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
                      setLines((current) => [
                        ...current,
                        { key: nextKey++, productId: product.id, description: product.name, quantity: "1", unitPrice: String(Number(product.sellingPrice)) },
                      ]);
                      setSearch("");
                    }}
                  >
                    <span className="min-w-0 truncate">{product.name}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{formatKobo(toKobo(product.sellingPrice) ?? ZERO, business.currency)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No product matches. You can add a custom line instead.</p>
          )
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-self-start rounded-full"
          onClick={() => setLines((current) => [...current, { key: nextKey++, description: "", quantity: "1", unitPrice: "" }])}
        >
          <Plus aria-hidden="true" />
          Add a custom line
        </Button>
      </div>

      {lines.length > 0 ? (
        <ul className="grid gap-3" aria-label="Items on this invoice">
          {priced.map(({ line, price, quantityOk, total: lineTotal }) => (
            <li key={line.key} className="grid gap-3 rounded-2xl border bg-card p-4">
              <div className="flex items-start gap-2">
                <FormField id={`desc-${line.key}`} label="Description" className="flex-1" error={line.description.trim() ? undefined : "Describe the item."}>
                  <Input
                    id={`desc-${line.key}`}
                    value={line.description}
                    maxLength={300}
                    aria-invalid={!line.description.trim()}
                    aria-describedby={`desc-${line.key}-message`}
                    className="h-11"
                    onChange={(event) => change(line.key, { description: event.target.value })}
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-6 size-9"
                  aria-label={`Remove ${line.description || "this line"}`}
                  onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField id={`qty-${line.key}`} label="Quantity" error={quantityOk ? undefined : "Enter a quantity."}>
                  <Input
                    id={`qty-${line.key}`}
                    inputMode="decimal"
                    value={line.quantity}
                    aria-invalid={!quantityOk}
                    aria-describedby={`qty-${line.key}-message`}
                    className="h-11"
                    onChange={(event) => change(line.key, { quantity: event.target.value })}
                  />
                </FormField>
                <FormField id={`price-${line.key}`} label="Price each" error={price === null ? "Enter a price." : undefined}>
                  <Input
                    id={`price-${line.key}`}
                    inputMode="decimal"
                    value={line.unitPrice}
                    aria-invalid={price === null}
                    aria-describedby={`price-${line.key}-message`}
                    className="h-11"
                    onChange={(event) => change(line.key, { unitPrice: event.target.value })}
                  />
                </FormField>
              </div>
              <p className="text-right text-sm text-muted-foreground">
                Line total <span className="font-medium text-foreground tabular-nums">{formatKobo(lineTotal, business.currency)}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="invoice-discount" label="Discount" optional error={discountOk ? undefined : "More than the total."}>
          <Input
            id="invoice-discount"
            inputMode="decimal"
            value={discount}
            aria-invalid={!discountOk}
            aria-describedby="invoice-discount-message"
            className="h-11"
            onChange={(event) => setDiscount(event.target.value)}
          />
        </FormField>
        <FormField id="invoice-tax" label="Tax rate (%)" optional hint="For example 7.5 for VAT." error={taxKobo === null ? "Enter a percentage." : undefined}>
          <Input
            id="invoice-tax"
            inputMode="decimal"
            value={taxRate}
            aria-invalid={taxKobo === null}
            aria-describedby="invoice-tax-message"
            className="h-11"
            onChange={(event) => setTaxRate(event.target.value)}
          />
        </FormField>
        <FormField id="invoice-issue" label="Issue date">
          <Input id="invoice-issue" type="date" max={today} value={issueDate} className="h-11" onChange={(event) => setIssueDate(event.target.value)} />
        </FormField>
        <FormField id="invoice-due" label="Due date">
          <Input id="invoice-due" type="date" min={issueDate} value={dueDate} className="h-11" onChange={(event) => setDueDate(event.target.value)} />
        </FormField>
      </div>
      <FormField id="invoice-notes" label="Notes" optional hint="Shown on the invoice, e.g. what the work was for.">
        <Textarea id="invoice-notes" rows={2} value={notes} maxLength={1000} onChange={(event) => setNotes(event.target.value)} />
      </FormField>
      <FormField id="invoice-terms" label="Payment terms" optional hint="E.g. bank account details, or when late payment is charged.">
        <Textarea id="invoice-terms" rows={3} value={terms} maxLength={1000} onChange={(event) => setTerms(event.target.value)} />
      </FormField>

      <div className="grid gap-3 border-t pt-4">
        <dl className="grid gap-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{formatKobo(subtotal, business.currency)}</dd>
          </div>
          {discountOk && discountKobo !== null && discountKobo > ZERO ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className="tabular-nums">−{formatKobo(discountKobo, business.currency)}</dd>
            </div>
          ) : null}
          {taxKobo !== null && taxKobo > ZERO ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="tabular-nums">{formatKobo(taxKobo, business.currency)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between text-lg font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatKobo(total, business.currency)}</dd>
          </div>
        </dl>
        {problem && lines.length > 0 ? (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        ) : null}
        <Button type="button" className="h-12 rounded-full text-base" disabled={!!problem || create.isPending} onClick={submit}>
          {create.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Create invoice · {formatKobo(total, business.currency)}
        </Button>
      </div>
    </div>
  );
};

export default InvoiceForm;
