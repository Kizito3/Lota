"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useReceivePurchase } from "@/features/purchases/mutations";
import { formatQuantity } from "@/library/money";

interface Props {
  businessId: string;
  purchaseId: string;
  items: PurchaseItem[];
}

const remainingOf = (item: PurchaseItem) => Math.round((Number(item.quantityOrdered) - Number(item.quantityReceived)) * 1000) / 1000;

/** Records a delivery. Everything still expected is filled in; lower a quantity if only some arrived. */
const ReceivePanel = ({ businessId, purchaseId, items }: Props) => {
  const router = useRouter();
  const receive = useReceivePurchase();
  const open = items.filter((item) => remainingOf(item) > 0);
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(open.map((item) => [item.id, String(remainingOf(item))])),
  );

  const problems = open.map((item) => {
    const raw = (amounts[item.id] ?? "").trim();
    if (raw === "" || Number(raw) === 0) return null;
    if (!/^\d{1,9}(\.\d{1,3})?$/.test(raw)) return "Enter a number.";
    if (Number(raw) > remainingOf(item)) return `Only ${formatQuantity(remainingOf(item))} expected.`;
    return null;
  });
  const entries = open.flatMap((item) => {
    const raw = (amounts[item.id] ?? "").trim();
    return raw !== "" && Number(raw) > 0 ? [{ itemId: item.id, quantity: raw }] : [];
  });
  const blocked = problems.some(Boolean) || entries.length === 0;

  return (
    <section aria-labelledby="receive-heading" className="grid gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="grid gap-1">
        <h2 id="receive-heading" className="font-display text-2xl">
          Receive delivery
        </h2>
        <p className="text-sm text-muted-foreground">
          Enter how much of each product arrived. Stock goes up and you owe the supplier for it.
        </p>
      </div>
      <ul className="grid gap-3">
        {open.map((item, index) => (
          <li key={item.id} className="grid gap-1.5">
            <label htmlFor={`recv-${item.id}`} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{item.productName}</span>
              <span className="text-muted-foreground">
                {formatQuantity(remainingOf(item))} {item.unit} still expected
              </span>
            </label>
            <Input
              id={`recv-${item.id}`}
              inputMode="decimal"
              value={amounts[item.id] ?? ""}
              className="h-11"
              aria-invalid={!!problems[index]}
              aria-describedby={problems[index] ? `recv-${item.id}-message` : undefined}
              onChange={(event) => setAmounts((current) => ({ ...current, [item.id]: event.target.value }))}
            />
            {problems[index] ? (
              <p id={`recv-${item.id}-message`} role="alert" className="text-sm text-destructive">
                {problems[index]}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <Button
        type="button"
        className="h-11 rounded-full"
        disabled={blocked || receive.isPending}
        onClick={() => receive.mutate({ businessId, purchaseId, items: entries }, { onSuccess: () => router.refresh() })}
      >
        {receive.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <PackageCheck aria-hidden="true" />}
        Receive into stock
      </Button>
    </section>
  );
};

export default ReceivePanel;
