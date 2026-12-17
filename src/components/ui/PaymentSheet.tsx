"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HandCoins, Loader2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { paymentFormSchema, type PaymentFormValues } from "@/library/forms";

export interface PaymentEntry {
  method: SalePaymentMethod;
  amount: string;
  label?: string;
  reference?: string;
}

interface Props {
  title: string;
  /** Ends with the owed amount, e.g. "They owe ₦5,000.". */
  description: string;
  triggerLabel: string;
  /** What is owed, as a decimal string. The amount cannot be more. */
  owed: string;
  /** Shown when the amount is more than is owed, e.g. "They only owe ₦5,000. Enter that or less.". */
  limitMessage: string;
  pending: boolean;
  /** Records the payment. Call `done` when it worked so the panel closes. */
  onRecord: (entry: PaymentEntry, done: () => void) => void;
}

const METHODS: { value: SalePaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "pos", label: "POS" },
  { value: "other", label: "Other" },
];

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

/** Records a payment against a balance (a customer paying you, or you paying a supplier). */
const PaymentSheet = ({ title, description, triggerLabel, owed, limitMessage, pending, onRecord }: Props) => {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<SalePaymentMethod>("cash");
  const [problem, setProblem] = useState("");
  const owedNumber = Number(owed);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: { amount: "", reference: "", label: "" },
  });

  const onSubmit = (values: PaymentFormValues) => {
    setProblem("");
    if (Number(values.amount) <= 0) return setProblem("Enter an amount greater than zero.");
    if (Number(values.amount) > owedNumber) return setProblem(limitMessage);
    if (method === "other" && !values.label) return setProblem("Say what the other payment method is.");

    onRecord(
      {
        method,
        amount: values.amount,
        label: method === "other" ? values.label : undefined,
        reference: values.reference || undefined,
      },
      () => {
        setOpen(false);
        reset();
        setMethod("cash");
      },
    );
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="h-11 rounded-full px-5" disabled={owedNumber <= 0}>
          <HandCoins aria-hidden="true" />
          {triggerLabel}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl font-normal">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 px-4 pb-6">
          <FormField id="payment-amount" label="Amount" error={errors.amount?.message}>
            <div className="flex gap-2">
              <Input id="payment-amount" inputMode="decimal" autoComplete="off" className="h-11" aria-invalid={!!errors.amount} aria-describedby="payment-amount-message" {...register("amount")} />
              <Button type="button" variant="outline" className="h-11" onClick={() => setValue("amount", owed, { shouldValidate: true })}>
                Pay all
              </Button>
            </div>
          </FormField>
          <FormField id="payment-method" label="Paid by">
            <select id="payment-method" value={method} className={selectClass} onChange={(event) => setMethod(event.target.value as SalePaymentMethod)}>
              {METHODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </FormField>
          {method === "other" ? (
            <FormField id="payment-label" label="Which method?" error={errors.label?.message}>
              <Input id="payment-label" className="h-11" aria-invalid={!!errors.label} aria-describedby="payment-label-message" {...register("label")} />
            </FormField>
          ) : null}
          <FormField id="payment-reference" label="Reference" optional hint="A transfer reference or note, if you have one." error={errors.reference?.message}>
            <Input id="payment-reference" autoComplete="off" className="h-11" aria-describedby="payment-reference-message" {...register("reference")} />
          </FormField>
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
          <Button type="submit" className="h-11 rounded-full" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {triggerLabel}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default PaymentSheet;
