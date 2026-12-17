"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useCreateSale } from "@/features/sales/mutations";
import { formatKobo, formatQuantity, fromKobo, lineKobo, toKobo } from "@/library/money";
import Checkout, { type CartLine, type PayLine } from "./Checkout";
import ProductPicker from "./ProductPicker";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency" | "allowNegativeStock">;
  products: PosProduct[];
  customers: CustomerOption[];
}

interface StoredLine {
  productId: string;
  quantity: string;
}

const ZERO = BigInt(0);
let nextId = 1;
const newPayment = (): PayLine => ({ id: `pay-${nextId++}`, method: "cash", amount: "", auto: true, label: "" });

/** The sale screen: choose products on the left, check out on the right. */
const Pos = ({ business, products, customers: initialCustomers }: Props) => {
  const router = useRouter();
  const createSale = useCreateSale();
  const [cart, setCart] = useState<StoredLine[]>([]);
  const [discount, setDiscount] = useState("");
  const [customers, setCustomers] = useState(initialCustomers);
  const [customer, setCustomer] = useState<CustomerOption | null>(null);
  const [payments, setPayments] = useState<PayLine[]>(() => [newPayment()]);
  const [tendered, setTendered] = useState("");

  const byId = new Map(products.map((product) => [product.id, product]));

  const lines: CartLine[] = cart.flatMap((stored) => {
    const product = byId.get(stored.productId);
    if (!product) return [];
    const quantity = Number(stored.quantity);
    const valid = /^\d{1,9}(\.\d{1,3})?$/.test(stored.quantity.trim()) && quantity > 0;
    const price = toKobo(product.sellingPrice) ?? ZERO;
    let problem: string | null = null;
    if (!valid) problem = "Enter a quantity greater than zero.";
    else if (product.trackStock && !business.allowNegativeStock && quantity > Number(product.stockQuantity)) {
      problem = `Only ${formatQuantity(product.stockQuantity)} ${product.unit} in stock.`;
    }
    return [{ product, quantity: stored.quantity, lineKobo: valid ? lineKobo(price, stored.quantity) : ZERO, problem }];
  });

  const subtotal = lines.reduce((sum, line) => sum + line.lineKobo, ZERO);
  const discountKobo = discount.trim() === "" ? ZERO : toKobo(discount);
  const discountProblem =
    discountKobo === null
      ? "Enter the discount as an amount, e.g. 500."
      : discountKobo > subtotal
        ? "The discount cannot be more than the total."
        : null;
  const total = subtotal - (discountKobo !== null && discountProblem === null ? discountKobo : ZERO);

  // Typed amounts count as written. The first line still set to "auto" takes whatever is left.
  const typed = payments.map((line) => (line.auto ? ZERO : (toKobo(line.amount) ?? ZERO)));
  const typedSum = typed.reduce((sum, value) => sum + value, ZERO);
  const firstAuto = payments.findIndex((line) => line.auto);
  const remaining = total > typedSum ? total - typedSum : ZERO;
  const effective = payments.map((_, index) => (index === firstAuto ? remaining : typed[index]));
  const paid = effective.reduce((sum, value) => sum + value, ZERO);
  const credit = total > paid ? total - paid : ZERO;

  const cashPaid = payments.reduce((sum, line, index) => (line.method === "cash" ? sum + effective[index] : sum), ZERO);
  const tenderedKobo = tendered.trim() === "" ? null : toKobo(tendered);
  const change = tenderedKobo !== null && tenderedKobo > cashPaid ? tenderedKobo - cashPaid : ZERO;

  let problem: string | null = null;
  if (lines.some((line) => line.problem)) problem = "Fix the highlighted items first.";
  else if (discountProblem) problem = discountProblem;
  else if (lines.length > 0 && total <= ZERO) problem = "The sale total must be more than zero.";
  else if (paid > total) problem = "The payments add up to more than the total.";
  else if (payments.some((line, index) => line.method === "other" && effective[index] > ZERO && !line.label.trim())) {
    problem = "Say what the other payment method is.";
  } else if (payments.some((line) => !line.auto && line.amount.trim() !== "" && toKobo(line.amount) === null)) {
    problem = "Check the payment amounts.";
  } else if (credit > ZERO && !customer) problem = "Choose a customer to sell on credit.";

  const inCart = Object.fromEntries(cart.map((line) => [line.productId, Number(line.quantity) || 0]));

  const add = (product: PosProduct) =>
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (!existing) return [...current, { productId: product.id, quantity: "1" }];
      const quantity = String(Math.round((Number(existing.quantity) + 1) * 1000) / 1000);
      return current.map((line) => (line === existing ? { ...line, quantity } : line));
    });

  const setQuantity = (productId: string, quantity: string) =>
    setCart((current) => current.map((line) => (line.productId === productId ? { ...line, quantity } : line)));

  const step = (productId: string, direction: 1 | -1) =>
    setCart((current) =>
      current.flatMap((line) => {
        if (line.productId !== productId) return [line];
        const next = Math.round((Number(line.quantity) + direction) * 1000) / 1000;
        return next > 0 ? [{ ...line, quantity: String(next) }] : [];
      }),
    );

  const submit = () => {
    if (problem || lines.length === 0) return;
    const body: CreateSaleBody = {
      customerId: customer?.id,
      items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity.trim() })),
      payments: payments.flatMap((line, index) =>
        effective[index] > ZERO
          ? [{ method: line.method, amount: fromKobo(effective[index]), label: line.method === "other" ? line.label.trim() : undefined }]
          : [],
      ),
      discount: discountKobo && discountKobo > ZERO ? fromKobo(discountKobo) : undefined,
    };

    createSale.mutate(
      { businessId: business.id, body },
      { onSuccess: (sale) => router.push(`/app/${business.slug}/sales/${sale.id}`) },
    );
  };

  return (
    <div className="grid gap-6 pb-20 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pb-0">
      <ProductPicker
        products={products}
        currency={business.currency}
        allowNegativeStock={business.allowNegativeStock}
        inCart={inCart}
        onAdd={add}
      />
      <Checkout
        business={business}
        lines={lines}
        discount={discount}
        discountProblem={discountProblem}
        subtotal={subtotal}
        total={total}
        customers={customers}
        customer={customer}
        payments={payments}
        effective={effective}
        paid={paid}
        credit={credit}
        tendered={tendered}
        change={change}
        problem={problem}
        submitting={createSale.isPending}
        onQuantity={setQuantity}
        onStep={step}
        onRemove={(productId) => setCart((current) => current.filter((line) => line.productId !== productId))}
        onDiscount={setDiscount}
        onCustomer={setCustomer}
        onCustomerAdded={(added) => setCustomers((current) => [...current, added].sort((a, b) => a.name.localeCompare(b.name)))}
        onPayment={(id, change) => setPayments((current) => current.map((line) => (line.id === id ? { ...line, ...change } : line)))}
        onAddPayment={() => setPayments((current) => [...current, { ...newPayment(), auto: false }])}
        onRemovePayment={(id) =>
          setPayments((current) => {
            const left = current.filter((line) => line.id !== id);
            // Keep one line following the balance, so a removed split goes back to "pay the rest".
            return left.some((line) => line.auto) ? left : left.map((line, index) => (index === 0 ? { ...line, auto: true } : line));
          })
        }
        onTendered={setTendered}
        onSubmit={submit}
      />

      {cart.length > 0 ? (
        <button
          type="button"
          onClick={() => document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth" })}
          className="fixed inset-x-4 bottom-4 z-[60] flex h-14 items-center justify-between rounded-full bg-primary px-6 text-primary-foreground shadow-lg lg:hidden"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart className="size-5" aria-hidden="true" />
            Review sale ({cart.length})
          </span>
          <span className="font-medium tabular-nums">{formatKobo(total, business.currency)}</span>
        </button>
      ) : null}
    </div>
  );
};

export default Pos;
