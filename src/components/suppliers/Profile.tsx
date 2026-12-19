import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Phone, User } from "lucide-react";
import StatusBadge from "@/components/purchases/StatusBadge";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import ArchiveSupplierButton from "./ArchiveSupplierButton";
import PaySupplierDialog from "./PaySupplierDialog";
import SupplierFormDialog from "./SupplierFormDialog";

interface Props {
  business: Business;
  supplier: SupplierDetail;
}

const METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  bank_transfer: "Transfer",
  pos: "POS",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  other: "Other",
};

const SupplierProfile = ({ business, supplier }: Props) => {
  const base = `/app/${business.slug}`;
  const money = (value: string) => formatMoney(value, business.currency);
  const owes = Number(supplier.outstandingBalance) > 0;
  const canPay = business.role === "owner" || business.role === "manager";

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <Link href={`${base}/suppliers`} className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Suppliers
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2">
            <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{supplier.name}</h1>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {supplier.contactName ? (
                <li className="flex items-center gap-1.5">
                  <User className="size-4" aria-hidden="true" />
                  {supplier.contactName}
                </li>
              ) : null}
              {supplier.phone ? (
                <li className="flex items-center gap-1.5">
                  <Phone className="size-4" aria-hidden="true" />
                  {supplier.phone}
                </li>
              ) : null}
              {supplier.email ? (
                <li className="flex items-center gap-1.5">
                  <Mail className="size-4" aria-hidden="true" />
                  {supplier.email}
                </li>
              ) : null}
              {supplier.address ? (
                <li className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden="true" />
                  {supplier.address}
                </li>
              ) : null}
            </ul>
            {supplier.notes ? <p className="max-w-prose text-sm">{supplier.notes}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canPay ? <PaySupplierDialog businessId={business.id} currency={business.currency} supplier={supplier} /> : null}
            <SupplierFormDialog businessId={business.id} supplier={supplier} />
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <dt className="text-sm text-muted-foreground">You owe them</dt>
          <dd className={`text-lg font-medium tabular-nums [overflow-wrap:anywhere] sm:text-3xl ${owes ? "" : "text-muted-foreground"}`}>{money(supplier.outstandingBalance)}</dd>
          <p className="mt-3 text-sm text-muted-foreground">What you owe grows when an order is delivered, and falls when you pay.</p>
        </div>
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <dt className="text-sm text-muted-foreground">Supplier since</dt>
          <dd className="text-lg font-medium sm:text-3xl">{formatDate(supplier.createdAt)}</dd>
        </div>
      </dl>

      <section aria-labelledby="orders-heading" className="grid gap-3">
        <h2 id="orders-heading" className="font-display text-2xl">Recent orders</h2>
        {supplier.purchases.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No orders to this supplier yet.</p>
        ) : (
          <ul className="grid gap-2">
            {supplier.purchases.map((purchase) => (
              <li key={purchase.id}>
                <Link href={`${base}/purchases/${purchase.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-3 transition-colors hover:bg-secondary/60">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{purchase.poNumber}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{formatDate(purchase.orderDate)}</span>
                  </span>
                  <StatusBadge status={purchase.status} />
                  <span className="w-28 text-right font-medium tabular-nums">{money(purchase.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="payments-heading" className="grid gap-3">
        <h2 id="payments-heading" className="font-display text-2xl">Payments to this supplier</h2>
        {supplier.payments.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No payments recorded.</p>
        ) : (
          <ul className="grid gap-2">
            {supplier.payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-3">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium">{formatDate(payment.paidAt)}</span>
                  <span className="ml-2 text-muted-foreground">
                    {payment.method === "other" ? (payment.methodLabel ?? "Other") : (METHOD_LABELS[payment.method] ?? payment.method)}
                    {payment.poNumber ? ` · for ${payment.poNumber}` : ""}
                    {payment.reference ? ` · ${payment.reference}` : ""}
                    {payment.recordedByName ? ` · ${payment.recordedByName}` : ""}
                  </span>
                </span>
                <span className="font-medium tabular-nums">{money(payment.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canPay ? (
        <div>
          <ArchiveSupplierButton businessId={business.id} supplierId={supplier.id} name={supplier.name} redirectTo={`${base}/suppliers`} />
        </div>
      ) : null}
    </div>
  );
};

export default SupplierProfile;
