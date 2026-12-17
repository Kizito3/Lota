"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus } from "lucide-react";
import CategoryField from "@/components/ui/CategoryField";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCreateExpense, useCreateExpenseCategory, useUpdateExpense } from "@/features/expenses/mutations";
import { expenseFormSchema, type ExpenseFormValues } from "@/features/expenses/schemas";

interface Props {
  businessId: string;
  categories: ExpenseCategory[];
  /** Today in Lagos. The date cannot be later, and a new expense starts on it. */
  today: string;
  /** Present when editing. */
  expense?: ExpenseListItem;
}

const METHODS: { value: ExpenseMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "pos", label: "POS" },
  { value: "other", label: "Other" },
];

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

/** Record an expense, or edit one, in a panel over the page. */
const ExpenseFormDialog = ({ businessId, categories, today, expense }: Props) => {
  const router = useRouter();
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const createCategory = useCreateExpenseCategory();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<ExpenseMethod>(expense?.method ?? "cash");
  const [problem, setProblem] = useState("");
  const editing = !!expense;
  const pending = create.isPending || update.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      categoryId: expense?.categoryId ?? "",
      description: expense?.description ?? "",
      amount: expense?.amount ? String(Number(expense.amount)) : "",
      label: expense?.methodLabel ?? "",
      date: expense?.expenseDate ?? today,
    },
  });

  const onSubmit = (values: ExpenseFormValues) => {
    setProblem("");
    if (values.date > today) return setProblem("The date cannot be in the future.");
    if (method === "other" && !values.label) return setProblem("Say what the other payment method is.");

    const body: ExpenseBody = {
      categoryId: values.categoryId,
      description: values.description,
      amount: values.amount,
      method,
      label: method === "other" ? values.label : undefined,
      date: values.date,
    };
    const done = {
      onSuccess: () => {
        setOpen(false);
        if (!editing) {
          reset({ categoryId: values.categoryId, description: "", amount: "", label: "", date: today });
          setMethod("cash");
        }
        router.refresh();
      },
    };
    if (expense) update.mutate({ businessId, expenseId: expense.id, body }, done);
    else create.mutate({ businessId, body }, done);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {editing ? (
          <Button variant="ghost" size="icon" className="size-10" aria-label={`Edit ${expense.description}`}>
            <Pencil aria-hidden="true" />
          </Button>
        ) : (
          <Button className="h-11 rounded-full px-5">
            <Plus aria-hidden="true" />
            Add expense
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl font-normal">{editing ? "Edit expense" : "New expense"}</SheetTitle>
          <SheetDescription>Money your business spent that is not stock for sale, like rent, fuel or salaries.</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 px-4 pb-6">
          <FormField id="expense-category" label="Category" error={errors.categoryId?.message}>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryField
                  id="expense-category"
                  categories={categories}
                  value={field.value}
                  onChange={field.onChange}
                  onCreate={(name) => createCategory.mutateAsync({ businessId, name })}
                  placeholder="Choose a category"
                  newPlaceholder="e.g. Generator fuel"
                  invalid={!!errors.categoryId}
                />
              )}
            />
          </FormField>
          <FormField id="expense-description" label="What was it for?" error={errors.description?.message}>
            <Input id="expense-description" autoComplete="off" className="h-11" aria-invalid={!!errors.description} aria-describedby="expense-description-message" {...register("description")} />
          </FormField>
          <FormField id="expense-amount" label="Amount" error={errors.amount?.message}>
            <Input id="expense-amount" inputMode="decimal" autoComplete="off" className="h-11" aria-invalid={!!errors.amount} aria-describedby="expense-amount-message" {...register("amount")} />
          </FormField>
          <FormField id="expense-date" label="Date" error={errors.date?.message}>
            <Input id="expense-date" type="date" max={today} className="h-11" aria-invalid={!!errors.date} aria-describedby="expense-date-message" {...register("date")} />
          </FormField>
          <FormField id="expense-method" label="Paid by">
            <select id="expense-method" value={method} className={selectClass} onChange={(event) => setMethod(event.target.value as ExpenseMethod)}>
              {METHODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </FormField>
          {method === "other" ? (
            <FormField id="expense-label" label="Which method?" error={errors.label?.message}>
              <Input id="expense-label" className="h-11" aria-invalid={!!errors.label} aria-describedby="expense-label-message" {...register("label")} />
            </FormField>
          ) : null}
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
          <Button type="submit" className="h-11 rounded-full" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {editing ? "Save changes" : "Record expense"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default ExpenseFormDialog;
