import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney, formatQuantity } from "@/library/money";
import { cn } from "@/library/utils";
import ReceiptActions from "./ReceiptActions";
import VoidSaleButton from "./VoidSaleButton";

interface Props {
  business: Business;
  sale: SaleDetail;
}

const METHOD_LABELS: Record<SalePayment["method"], string> = {
  cash: "Cash",
  bank_transfer: "Transfer",
  pos: "POS",
  other: "Other",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
};

const timeFormat = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

const Receipt = ({ business, sale }: Props) => {
  const money = (value: string) => formatMoney(value, business.currency);
  const owed = Number(sale.total) - Number(sale.amountPaid);
  const voided = sale.status === "voided";
  const canVoid = !voided && sale.status === "completed" && (business.role === "owner" || business.role === "manager");

  return (
    <div className="grid max-w-xl gap-6">
      <div className="grid gap-3 print:hidden">
        <Link
          href={`/app/${business.slug}/sales`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Sales
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{sale.saleNumber}</h1>
          <Link href={`/app/${business.slug}/sales?new=1`} className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-5")}>
            <Plus aria-hidden="true" />
            New sale
          </Link>
        </div>
      </div>

      <article aria-label={`Receipt ${sale.saleNumber}`} className="grid gap-5 rounded-2xl border bg-card p-6 sm:p-8 print:border-0 print:p-0">
        <header className="grid gap-1 text-center">
          <p className="font-display text-2xl">{business.name}</p>
          <p className="text-sm text-muted-foreground">
            {[business.address, business.city].filter(Boolean).join(", ")}
          </p>
          <p className="text-sm text-muted-foreground">{business.phone}</p>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 border-y py-3 text-sm">
          <p>
            <span className="font-medium">{sale.saleNumber}</span> ·{" "}
            <time dateTime={sale.createdAt}>
              {formatDate(sale.createdAt)}, {timeFormat.format(new Date(sale.createdAt))}
            </time>
          </p>
          {voided ? <Badge variant="destructive">Cancelled</Badge> : null}
        </div>
        <p className="-mt-3 text-sm text-muted-foreground">
          {sale.cashierName ? `Served by ${sale.cashierName}` : null}
          {sale.customerName ? `${sale.cashierName ? " · " : ""}Customer: ${sale.customerName}` : null}
        </p>

        <table className="w-full text-sm">
          <caption className="sr-only">Items sold</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className="pb-2 font-normal">Item</th>
              <th scope="col" className="pb-2 text-right font-normal">Qty</th>
              <th scope="col" className="pb-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((item) => (
              <tr key={item.id} className="border-t align-top">
                <td className="py-2 pr-3">
                  {item.productName}
                  <span className="block text-xs text-muted-foreground">{money(item.unitPrice)} each</span>
                </td>
                <td className="py-2 text-right tabular-nums">{formatQuantity(item.quantity)}</td>
                <td className="py-2 text-right tabular-nums">{money(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="grid gap-1.5 border-t pt-4 text-sm">
          {Number(sale.discountAmount) > 0 ? (
            <>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{money(sale.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Discount</dt>
                <dd className="tabular-nums">−{money(sale.discountAmount)}</dd>
              </div>
            </>
          ) : null}
          <div className="flex justify-between text-lg font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{money(sale.total)}</dd>
          </div>
          {sale.payments.map((payment) => (
            <div key={payment.id} className="flex justify-between">
              <dt className="text-muted-foreground">
                Paid by {payment.method === "other" ? (payment.methodLabel ?? "other") : METHOD_LABELS[payment.method]}
              </dt>
              <dd className="tabular-nums">{money(payment.amount)}</dd>
            </div>
          ))}
          {owed > 0 && !voided ? (
            <div className="flex justify-between font-medium">
              <dt>Balance owed</dt>
              <dd className="tabular-nums">{money(String(owed))}</dd>
            </div>
          ) : null}
        </dl>

        {voided ? (
          <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            Cancelled{sale.voidReason ? `: ${sale.voidReason}` : "."}
          </p>
        ) : (
          <p className="text-center text-sm text-muted-foreground">Thank you for your business!</p>
        )}
      </article>

      {voided ? null : <ReceiptActions business={business} sale={sale} />}
      {canVoid ? <VoidSaleButton businessId={business.id} saleId={sale.id} saleNumber={sale.saleNumber} /> : null}
    </div>
  );
};

export default Receipt;
