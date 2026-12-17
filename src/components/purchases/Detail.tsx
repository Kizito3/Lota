import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { formatDate } from "@/library/date";
import { formatKobo, formatMoney, formatQuantity, lineKobo, toKobo } from "@/library/money";
import { toWhatsAppNumber } from "@/library/phone";
import CancelPurchaseButton from "./CancelPurchaseButton";
import ReceivePanel from "./ReceivePanel";
import StatusBadge from "./StatusBadge";

interface Props {
  business: Business;
  purchase: PurchaseDetail;
}

const ZERO = BigInt(0);

const PurchaseDetails = ({ business, purchase }: Props) => {
  const base = `/app/${business.slug}`;
  const money = (value: string) => formatMoney(value, business.currency);
  const open = purchase.status === "ordered" || purchase.status === "partially_received";

  const receivedKobo = purchase.items.reduce((sum, item) => sum + lineKobo(toKobo(item.unitCost) ?? ZERO, item.quantityReceived), ZERO);
  const paidKobo = toKobo(purchase.amountPaid) ?? ZERO;
  const owedKobo = receivedKobo > paidKobo ? receivedKobo - paidKobo : ZERO;

  const message = [
    `Hello, this is ${business.name}. I would like to order:`,
    "",
    ...purchase.items.map((item) => `${formatQuantity(item.quantityOrdered)} ${item.unit} × ${item.productName}`),
    "",
    `Order ${purchase.poNumber}${purchase.expectedDate ? `, needed by ${formatDate(purchase.expectedDate)}` : ""}. Please confirm. Thank you!`,
  ].join("\n");
  const whatsapp = purchase.supplierPhone ? toWhatsAppNumber(purchase.supplierPhone) : null;

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="grid gap-3">
        <Link
          href={`${base}/purchases`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Purchases
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{purchase.poNumber}</h1>
          <StatusBadge status={purchase.status} />
        </div>
        <p className="text-muted-foreground">
          <Link href={`${base}/suppliers/${purchase.supplierId}`} className="font-medium text-foreground underline-offset-4 hover:underline">
            {purchase.supplierName}
          </Link>{" "}
          · ordered {formatDate(purchase.orderDate)}
          {purchase.createdByName ? ` by ${purchase.createdByName}` : ""}
          {purchase.expectedDate && open ? ` · expected ${formatDate(purchase.expectedDate)}` : ""}
          {purchase.receivedAt ? ` · received ${formatDate(purchase.receivedAt)}` : ""}
        </p>
        {purchase.notes ? <p className="text-sm">{purchase.notes}</p> : null}
      </div>

      <section aria-labelledby="items-heading" className="grid gap-3">
        <h2 id="items-heading" className="sr-only">
          Products on this order
        </h2>
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full min-w-[32rem] text-sm">
            <caption className="sr-only">Products ordered and received</caption>
            <thead className="text-left text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="p-3 font-normal">Product</th>
                <th scope="col" className="p-3 text-right font-normal">Ordered</th>
                <th scope="col" className="p-3 text-right font-normal">Received</th>
                <th scope="col" className="p-3 text-right font-normal">Cost each</th>
                <th scope="col" className="p-3 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody>
              {purchase.items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <th scope="row" className="p-3 text-left font-medium">{item.productName}</th>
                  <td className="p-3 text-right tabular-nums">{formatQuantity(item.quantityOrdered)}</td>
                  <td className="p-3 text-right tabular-nums">{formatQuantity(item.quantityReceived)}</td>
                  <td className="p-3 text-right tabular-nums">{money(item.unitCost)}</td>
                  <td className="p-3 text-right tabular-nums">{money(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="grid gap-1.5 justify-self-end text-sm sm:min-w-64">
          <div className="flex justify-between gap-6 text-lg font-medium">
            <dt>Order total</dt>
            <dd className="tabular-nums">{money(purchase.total)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted-foreground">Delivered so far</dt>
            <dd className="tabular-nums">{formatKobo(receivedKobo, business.currency)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted-foreground">Paid</dt>
            <dd className="tabular-nums">{money(purchase.amountPaid)}</dd>
          </div>
          {owedKobo > ZERO ? (
            <div className="flex justify-between gap-6 font-medium">
              <dt>Still owed on delivered goods</dt>
              <dd className="tabular-nums">{formatKobo(owedKobo, business.currency)}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      {open ? <ReceivePanel businessId={business.id} purchaseId={purchase.id} items={purchase.items} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        {open ? (
          <a
            href={`https://wa.me/${whatsapp ?? ""}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-secondary"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {whatsapp ? "Send order on WhatsApp" : "Write order message (no phone saved)"}
          </a>
        ) : null}
        {purchase.status === "ordered" ? (
          <CancelPurchaseButton businessId={business.id} purchaseId={purchase.id} poNumber={purchase.poNumber} />
        ) : null}
      </div>
    </div>
  );
};

export default PurchaseDetails;
