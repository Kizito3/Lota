"use client";

import { MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney, formatQuantity } from "@/library/money";
import { toWhatsAppNumber } from "@/library/phone";

interface Props {
  business: Pick<Business, "name" | "currency">;
  sale: SaleDetail;
}

/** Print the receipt, or send it as a WhatsApp message to the customer. */
const ReceiptActions = ({ business, sale }: Props) => {
  const lines = [
    `*${business.name}*`,
    `Receipt ${sale.saleNumber}`,
    "",
    ...sale.items.map(
      (item) => `${formatQuantity(item.quantity)} × ${item.productName}  ${formatMoney(item.lineTotal, business.currency)}`,
    ),
    "",
    ...(Number(sale.discountAmount) > 0 ? [`Discount: -${formatMoney(sale.discountAmount, business.currency)}`] : []),
    `*Total: ${formatMoney(sale.total, business.currency)}*`,
    `Paid: ${formatMoney(sale.amountPaid, business.currency)}`,
    ...(Number(sale.total) > Number(sale.amountPaid)
      ? [`Balance owed: ${formatMoney(Number(sale.total) - Number(sale.amountPaid), business.currency)}`]
      : []),
    "",
    "Thank you for your business!",
  ];
  const number = sale.customerPhone ? toWhatsAppNumber(sale.customerPhone) : null;
  const href = `https://wa.me/${number ?? ""}?text=${encodeURIComponent(lines.join("\n"))}`;

  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <Button type="button" className="h-11 rounded-full px-5" onClick={() => window.print()}>
        <Printer aria-hidden="true" />
        Print receipt
      </Button>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-secondary"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        Send on WhatsApp
      </a>
    </div>
  );
};

export default ReceiptActions;
