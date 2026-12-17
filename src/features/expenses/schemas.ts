import { z } from "zod";

export const expenseFormSchema = z.object({
  categoryId: z.string().min(1, "Choose a category."),
  description: z.string().trim().min(1, "Say what the money was spent on.").max(500, "Keep the description under 500 characters."),
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter the amount, e.g. 2500 or 2500.50.")
    .refine((value) => Number(value) > 0, "Enter an amount greater than zero."),
  label: z.string().trim().max(60, "Keep this under 60 characters."),
  date: z.string().min(1, "Choose a date."),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
