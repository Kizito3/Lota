import { formatDate } from "@/library/date";
import { formatKobo, formatMoney, formatQuantity, toKobo } from "@/library/money";
import InvoiceStatusBadge from "./InvoiceStatusBadge";

interface Props {
  invoice: InvoiceDetail;
}

const ZERO = BigInt(0);

const METHOD_LABELS: Record<InvoicePaymentRecord["method"], string> = {
  cash: "Cash",
  bank_transfer: "Transfer",
  pos: "POS",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  other: "Other",
};

/** The invoice itself, as it is read on screen, printed, or opened from a shared link. */
const InvoiceDocument = ({ invoice }: Props) => {
  const money = (value: string) => formatMoney(value, invoice.currency);
  const totalKobo = toKobo(invoice.total) ?? ZERO;
  const paidKobo = toKobo(invoice.amountPaid) ?? ZERO;
  const dueKobo = invoice.status === "void" || totalKobo < paidKobo ? ZERO : totalKobo - paidKobo;
  const { business, customer } = invoice;

  return (
    <article aria-label={`Invoice ${invoice.invoiceNumber}`} className="grid gap-8 rounded-2xl border bg-card p-6 sm:p-10 print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="grid gap-1">
          <p className="font-display text-2xl">{business.name}</p>
          <p className="text-sm text-muted-foreground">{[business.address, business.city].filter(Boolean).join(", ")}</p>
          <p className="text-sm text-muted-foreground">{[business.phone, business.email].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="grid justify-items-end gap-2 text-right">
          <p className="font-display text-3xl tracking-tight">Invoice</p>
          <p className="font-medium">{invoice.invoiceNumber}</p>
          <InvoiceStatusBadge status={invoice.status} overdue={invoice.overdue} />
        </div>
      </header>

      <section className="grid gap-6 sm:grid-cols-2" aria-label="Parties and dates">
        <div className="grid gap-1 text-sm">
          <p className="text-muted-foreground">Billed to</p>
          <p className="font-medium">{customer.name}</p>
          {customer.address ? <p>{customer.address}</p> : null}
          {customer.phone || customer.email ? <p className="text-muted-foreground">{[customer.phone, customer.email].filter(Boolean).join(" · ")}</p> : null}
        </div>
        <dl className="grid gap-1 text-sm sm:justify-self-end sm:text-right">
          <div className="flex justify-between gap-6 sm:justify-end">
            <dt className="text-muted-foreground">Issued</dt>
            <dd>{formatDate(invoice.issueDate)}</dd>
          </div>
          <div className="flex justify-between gap-6 sm:justify-end">
            <dt className="text-muted-foreground">Due</dt>
            <dd className={invoice.overdue ? "font-medium text-destructive" : undefined}>{formatDate(invoice.dueDate)}</dd>
          </div>
        </dl>
      </section>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <caption className="sr-only">Items on this invoice</caption>
          <thead className="text-left text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="py-2 pr-3 font-normal">Description</th>
              <th scope="col" className="px-3 py-2 text-right font-normal">Qty</th>
              <th scope="col" className="px-3 py-2 text-right font-normal">Price</th>
              <th scope="col" className="py-2 pl-3 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id} className="border-b align-top last:border-0">
                <th scope="row" className="py-2 pr-3 text-left font-normal">{item.description}</th>
                <td className="px-3 py-2 text-right tabular-nums">{formatQuantity(item.quantity)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(item.unitPrice)}</td>
                <td className="py-2 pl-3 text-right tabular-nums">{money(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="grid gap-1.5 justify-self-end text-sm sm:min-w-72">
        <div className="flex justify-between gap-8">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular-nums">{money(invoice.subtotal)}</dd>
        </div>
        {Number(invoice.discountAmount) > 0 ? (
          <div className="flex justify-between gap-8">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="tabular-nums">−{money(invoice.discountAmount)}</dd>
          </div>
        ) : null}
        {Number(invoice.taxAmount) > 0 ? (
          <div className="flex justify-between gap-8">
            <dt className="text-muted-foreground">Tax</dt>
            <dd className="tabular-nums">{money(invoice.taxAmount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-8 border-t pt-1.5 text-lg font-medium">
          <dt>Total</dt>
          <dd className="tabular-nums">{money(invoice.total)}</dd>
        </div>
        {invoice.payments.map((payment) => (
          <div key={payment.id} className="flex justify-between gap-8">
            <dt className="text-muted-foreground">
              Paid {formatDate(payment.createdAt)} ·{" "}
              {payment.method === "other" ? (payment.methodLabel ?? "Other") : METHOD_LABELS[payment.method]}
            </dt>
            <dd className="tabular-nums">−{money(payment.amount)}</dd>
          </div>
        ))}
        {invoice.status !== "void" ? (
          <div className="flex justify-between gap-8 font-medium">
            <dt>Balance due</dt>
            <dd className="tabular-nums">{formatKobo(dueKobo, invoice.currency)}</dd>
          </div>
        ) : null}
      </dl>

      {invoice.notes || invoice.terms ? (
        <footer className="grid gap-4 border-t pt-6 text-sm">
          {invoice.notes ? (
            <div className="grid gap-1">
              <p className="font-medium">Notes</p>
              <p className="whitespace-pre-line text-muted-foreground">{invoice.notes}</p>
            </div>
          ) : null}
          {invoice.terms ? (
            <div className="grid gap-1">
              <p className="font-medium">Payment terms</p>
              <p className="whitespace-pre-line text-muted-foreground">{invoice.terms}</p>
            </div>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
};

export default InvoiceDocument;
