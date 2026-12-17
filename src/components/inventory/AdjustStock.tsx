"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdjustStock } from "@/features/products/mutations";
import { stockAdjustmentSchema, type StockAdjustmentValues } from "@/features/products/schemas";
import { formatQuantity } from "@/library/money";
import { cn } from "@/library/utils";

interface Props {
  businessId: string;
  product: Pick<ProductDetail, "id" | "name" | "unit" | "stockQuantity">;
}

const MODES: { value: StockAdjustmentMode; label: string; hint: string }[] = [
  { value: "add", label: "Add stock", hint: "Goods arrived, or you found more than the count says." },
  { value: "remove", label: "Remove stock", hint: "Damaged, expired, lost or taken for personal use." },
  { value: "set", label: "Set the count", hint: "You counted the shelf. Enter what is really there." },
];

/** Changes how much of a product is in stock, and records why. */
const AdjustStock = ({ businessId, product }: Props) => {
  const router = useRouter();
  const adjustStock = useAdjustStock();
  const [mode, setMode] = useState<StockAdjustmentMode>("add");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StockAdjustmentValues>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: { quantity: "", reason: "" },
  });

  const current = MODES.find((item) => item.value === mode) ?? MODES[0];

  const onSubmit = (values: StockAdjustmentValues) => {
    adjustStock.mutate(
      {
        businessId,
        productId: product.id,
        mode,
        quantity: values.quantity,
        reason: values.reason.trim() || undefined,
      },
      {
        onSuccess: () => {
          reset();
          router.refresh();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="stock-heading">
      <div className="grid gap-1">
        <h2 id="stock-heading" className="font-medium">
          Stock on hand
        </h2>
        <p className="text-3xl font-medium tabular-nums">
          {formatQuantity(product.stockQuantity)} <span className="text-base font-normal text-muted-foreground">{product.unit}</span>
        </p>
      </div>

      <div role="group" aria-label="What to do" className="flex flex-wrap gap-1 rounded-full border p-1 text-sm">
        {MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={mode === item.value}
            onClick={() => setMode(item.value)}
            className={cn(
              "h-9 flex-1 rounded-full px-3 whitespace-nowrap transition-colors",
              mode === item.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">{current.hint}</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="adjust-quantity" label={mode === "set" ? `Counted (${product.unit})` : `Quantity (${product.unit})`} error={errors.quantity?.message}>
          <Input id="adjust-quantity" inputMode="decimal" aria-invalid={!!errors.quantity} aria-describedby="adjust-quantity-message" className="h-11" {...register("quantity")} />
        </FormField>
        <FormField id="adjust-reason" label="Reason" optional error={errors.reason?.message}>
          <Input id="adjust-reason" aria-invalid={!!errors.reason} aria-describedby="adjust-reason-message" className="h-11" placeholder="e.g. New delivery" {...register("reason")} />
        </FormField>
      </div>

      <div>
        <Button type="submit" className="h-11 rounded-full px-6" disabled={adjustStock.isPending}>
          {adjustStock.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Update stock
        </Button>
      </div>
    </form>
  );
};

export default AdjustStock;
