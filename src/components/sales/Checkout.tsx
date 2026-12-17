"use client";

import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatKobo, formatMoney, fromKobo } from "@/library/money";
import CustomerPicker from "@/components/ui/CustomerPicker";

export interface CartLine {
  product: PosProduct;
  quantity: string;
  /** The line's total in kobo. */
  lineKobo: bigint;
  /** A problem with this line, such as asking for more than is in stock. */
  problem: string | null;
}

export interface PayLine {
  id: string;
  method: SalePaymentMethod;
  /** What the cashier typed. Ignored while `auto` is set. */
  amount: string;
  /** The line follows whatever is still unpaid, until the cashier types an amount. */
  auto: boolean;
  label: string;
}

const METHOD_LABELS: Record<SalePaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Transfer",
  pos: "POS (card machine)",
  other: "Other",
};

const selectClass =
  "h-11 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

interface Props {
  business: Pick<Business, "id" | "currency">;
  lines: CartLine[];
  discount: string;
  discountProblem: string | null;
  subtotal: bigint;
  total: bigint;
  customers: CustomerOption[];
  customer: CustomerOption | null;
  payments: PayLine[];
  /** What each payment line counts for, in kobo, in the same order as `payments`. */
  effective: bigint[];
  paid: bigint;
  credit: bigint;
  tendered: string;
  change: bigint;
  problem: string | null;
  submitting: boolean;
  onQuantity: (productId: string, quantity: string) => void;
  onStep: (productId: string, direction: 1 | -1) => void;
  onRemove: (productId: string) => void;
  onDiscount: (value: string) => void;
  onCustomer: (customer: CustomerOption | null) => void;
  onCustomerAdded: (customer: CustomerOption) => void;
  onPayment: (id: string, change: Partial<PayLine>) => void;
  onAddPayment: () => void;
  onRemovePayment: (id: string) => void;
  onTendered: (value: string) => void;
  onSubmit: () => void;
}

/** The cart, customer, discount and payment, and the button that records the sale. */
const Checkout = (props: Props) => {
  const { business, lines, total, credit, payments, effective } = props;
  const empty = lines.length === 0;
  const hasCash = payments.some((line, index) => line.method === "cash" && effective[index] > BigInt(0));

  return (
    <section id="checkout" aria-labelledby="checkout-heading" className="grid content-start gap-6 rounded-2xl border bg-card p-4 sm:p-5 lg:sticky lg:top-0">
      <h2 id="checkout-heading" className="font-medium">
        Current sale
      </h2>

      {empty ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Tap a product to add it.
        </p>
      ) : (
        <ul className="grid gap-3">
          {lines.map((line) => (
            <li key={line.product.id} className="grid gap-2 border-b pb-3 last:border-b-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{line.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(line.product.sellingPrice, business.currency)} / {line.product.unit}
                  </p>
                </div>
                <p className="text-sm font-medium tabular-nums">{formatKobo(line.lineKobo, business.currency)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon-sm" onClick={() => props.onStep(line.product.id, -1)}>
                  <Minus aria-hidden="true" />
                  <span className="sr-only">One less {line.product.name}</span>
                </Button>
                <Input
                  aria-label={`Quantity of ${line.product.name}`}
                  inputMode="decimal"
                  value={line.quantity}
                  aria-invalid={!!line.problem}
                  className="h-8 w-20 text-center tabular-nums"
                  onChange={(event) => props.onQuantity(line.product.id, event.target.value)}
                />
                <Button type="button" variant="outline" size="icon-sm" onClick={() => props.onStep(line.product.id, 1)}>
                  <Plus aria-hidden="true" />
                  <span className="sr-only">One more {line.product.name}</span>
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" className="ml-auto" onClick={() => props.onRemove(line.product.id)}>
                  <Trash2 aria-hidden="true" />
                  <span className="sr-only">Remove {line.product.name}</span>
                </Button>
              </div>
              {line.problem ? (
                <p role="alert" className="text-xs text-destructive">
                  {line.problem}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <CustomerPicker
        businessId={business.id}
        currency={business.currency}
        customers={props.customers}
        selected={props.customer}
        onSelect={props.onCustomer}
        onAdded={props.onCustomerAdded}
      />

      <FormField id="sale-discount" label="Discount (₦)" optional error={props.discountProblem ?? undefined}>
        <Input
          id="sale-discount"
          inputMode="decimal"
          value={props.discount}
          aria-invalid={!!props.discountProblem}
          aria-describedby="sale-discount-message"
          className="h-11"
          onChange={(event) => props.onDiscount(event.target.value)}
        />
      </FormField>

      <dl className="grid gap-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular-nums">{formatKobo(props.subtotal, business.currency)}</dd>
        </div>
        {props.subtotal !== total ? (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="tabular-nums">−{formatKobo(props.subtotal - total, business.currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t pt-2 text-lg font-medium">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatKobo(total, business.currency)}</dd>
        </div>
      </dl>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Payment</legend>
        {payments.map((line, index) => (
          <div key={line.id} className="grid gap-2 rounded-xl border p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
              <select
                aria-label={`Payment ${index + 1} method`}
                value={line.method}
                className={selectClass}
                onChange={(event) => props.onPayment(line.id, { method: event.target.value as SalePaymentMethod })}
              >
                {(Object.keys(METHOD_LABELS) as SalePaymentMethod[]).map((method) => (
                  <option key={method} value={method}>
                    {METHOD_LABELS[method]}
                  </option>
                ))}
              </select>
              <Input
                aria-label={`Payment ${index + 1} amount`}
                inputMode="decimal"
                value={line.auto ? (effective[index] > BigInt(0) ? fromKobo(effective[index]) : "") : line.amount}
                placeholder="0.00"
                className="h-11 tabular-nums"
                onChange={(event) => props.onPayment(line.id, { amount: event.target.value, auto: false })}
              />
              {payments.length > 1 ? (
                <Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => props.onRemovePayment(line.id)}>
                  <Trash2 aria-hidden="true" />
                  <span className="sr-only">Remove payment {index + 1}</span>
                </Button>
              ) : (
                <span />
              )}
            </div>
            {line.method === "other" ? (
              <Input
                aria-label={`Payment ${index + 1}: what kind of payment`}
                placeholder="What kind? e.g. Cheque"
                value={line.label}
                maxLength={60}
                className="h-11"
                onChange={(event) => props.onPayment(line.id, { label: event.target.value })}
              />
            ) : null}
          </div>
        ))}
        {payments.length < 6 ? (
          <Button type="button" variant="ghost" className="justify-start" onClick={props.onAddPayment}>
            <Plus aria-hidden="true" />
            Split between payment methods
          </Button>
        ) : null}
      </fieldset>

      {hasCash ? (
        <FormField id="sale-tendered" label="Cash received (₦)" optional hint="Enter what the customer handed over to see their change.">
          <Input
            id="sale-tendered"
            inputMode="decimal"
            value={props.tendered}
            aria-describedby="sale-tendered-message"
            className="h-11"
            onChange={(event) => props.onTendered(event.target.value)}
          />
        </FormField>
      ) : null}
      {props.change > BigInt(0) ? (
        <p className="rounded-xl bg-accent p-3 text-center text-lg font-medium text-accent-foreground" aria-live="polite">
          Change to give: {formatKobo(props.change, business.currency)}
        </p>
      ) : null}

      {credit > BigInt(0) && !empty ? (
        <p className="rounded-xl border border-gold/60 bg-gold/15 p-3 text-sm" aria-live="polite">
          {formatKobo(credit, business.currency)} will be recorded as credit
          {props.customer ? ` on ${props.customer.name}'s account.` : ". Choose a customer to allow this."}
        </p>
      ) : null}

      {props.problem ? (
        <p role="alert" className="text-sm text-destructive">
          {props.problem}
        </p>
      ) : null}

      <Button type="button" className="h-12 rounded-full text-base" disabled={empty || props.submitting || !!props.problem} onClick={props.onSubmit}>
        {props.submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {empty ? "Record sale" : `Record sale · ${formatKobo(total, business.currency)}`}
      </Button>
    </section>
  );
};

export default Checkout;
