import Link from "next/link";
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { toWhatsAppNumber } from "@/library/phone";
import ArchiveCustomerButton from "./ArchiveCustomerButton";
import CustomerFormDialog from "./CustomerFormDialog";
import RecordPaymentDialog from "./RecordPaymentDialog";

interface Props {
  business: Business;
  customer: CustomerDetail;
}

const METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  bank_transfer: "Transfer",
  pos: "POS",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  other: "Other",
};

const PAYMENT_LABELS: Record<SalePaymentStatus, string> = { paid: "Paid", partially_paid: "Part paid", unpaid: "Unpaid" };

const CustomerProfile = ({ business, customer }: Props) => {
  const base = `/app/${business.slug}`;
  const money = (value: string) => formatMoney(value, business.currency);
  const owes = Number(customer.outstandingBalance) > 0;
  const canManage = business.role === "owner" || business.role === "manager";
  const whatsapp = customer.phone ? toWhatsAppNumber(customer.phone) : null;

  const unpaidSales = customer.sales.filter((sale) => sale.status === "completed" && sale.paymentStatus !== "paid");
  const reminder = [
    `Hello ${customer.name.split(" ")[0]},`,
    "",
    `This is a friendly reminder from ${business.name} that you have an outstanding balance of ${money(customer.outstandingBalance)}.`,
    ...(unpaidSales.length > 0
      ? ["", ...unpaidSales.map((sale) => `${sale.saleNumber} (${formatDate(sale.createdAt)}): ${money(String(Number(sale.total) - Number(sale.amountPaid)))} left`)]
      : []),
    "",
    "Please let us know when you can make the payment. Thank you!",
  ].join("\n");

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <Link href={`${base}/customers`} className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Customers
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2">
            <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{customer.name}</h1>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {customer.phone ? (
                <li className="flex items-center gap-1.5">
                  <Phone className="size-4" aria-hidden="true" />
                  {customer.phone}
                </li>
              ) : null}
              {customer.email ? (
                <li className="flex items-center gap-1.5">
                  <Mail className="size-4" aria-hidden="true" />
                  {customer.email}
                </li>
              ) : null}
              {customer.address ? (
                <li className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden="true" />
                  {customer.address}
                </li>
              ) : null}
            </ul>
            {customer.notes ? <p className="max-w-prose text-sm">{customer.notes}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RecordPaymentDialog businessId={business.id} currency={business.currency} customer={customer} />
            {canManage ? <CustomerFormDialog businessId={business.id} customer={customer} /> : null}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <dt className="text-sm text-muted-foreground">Owes you</dt>
          <dd className={`text-lg font-medium tabular-nums [overflow-wrap:anywhere] sm:text-3xl ${owes ? "" : "text-muted-foreground"}`}>{money(customer.outstandingBalance)}</dd>
          {owes ? (
            <a
              href={`https://wa.me/${whatsapp ?? ""}?text=${encodeURIComponent(reminder)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary sm:rounded-full sm:px-4 sm:text-sm"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {whatsapp ? "Remind on WhatsApp" : "Write a reminder (no phone saved)"}
            </a>
          ) : null}
        </div>
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <dt className="text-sm text-muted-foreground">Total spent</dt>
          <dd className="text-lg font-medium tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{money(customer.totalSpent)}</dd>
          <p className="mt-3 text-sm text-muted-foreground">Customer since {formatDate(customer.createdAt)}</p>
        </div>
      </dl>

      <section aria-labelledby="sales-heading" className="grid gap-3">
        <h2 id="sales-heading" className="font-display text-2xl">Recent sales</h2>
        {customer.sales.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No sales to this customer yet.</p>
        ) : (
          <ul className="grid gap-2">
            {customer.sales.map((sale) => (
              <li key={sale.id}>
                <Link href={`${base}/sales/${sale.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-3 transition-colors hover:bg-secondary/60">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{sale.saleNumber}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{formatDate(sale.createdAt)}</span>
                  </span>
                  {sale.status === "voided" ? (
                    <Badge variant="destructive" className="rounded-full">Cancelled</Badge>
                  ) : sale.paymentStatus !== "paid" ? (
                    <Badge variant="secondary" className="rounded-full bg-gold/25 text-foreground">{PAYMENT_LABELS[sale.paymentStatus]}</Badge>
                  ) : null}
                  <span className="w-28 text-right font-medium tabular-nums">{money(sale.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="payments-heading" className="grid gap-3">
        <h2 id="payments-heading" className="font-display text-2xl">Payments toward debt</h2>
        {customer.payments.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No debt payments recorded.</p>
        ) : (
          <ul className="grid gap-2">
            {customer.payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-3">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium">{formatDate(payment.createdAt)}</span>
                  <span className="ml-2 text-muted-foreground">
                    {payment.method === "other" ? (payment.methodLabel ?? "Other") : (METHOD_LABELS[payment.method] ?? payment.method)}
                    {payment.reference ? ` · ${payment.reference}` : ""}
                    {payment.receivedByName ? ` · received by ${payment.receivedByName}` : ""}
                  </span>
                </span>
                <span className="font-medium tabular-nums">{money(payment.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canManage ? (
        <div>
          <ArchiveCustomerButton businessId={business.id} customerId={customer.id} name={customer.name} redirectTo={`${base}/customers`} />
        </div>
      ) : null}
    </div>
  );
};

export default CustomerProfile;
