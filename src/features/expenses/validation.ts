import "server-only";
import { z } from "zod";
import { money, optionalText } from "@/library/validation";

export const expenseSchema = z.object({
  categoryId: z.uuid("Choose a category."),
  description: z.string().trim().min(1, "Say what the money was spent on.").max(500, "Keep the description under 500 characters."),
  amount: money,
  method: z.enum(["cash", "bank_transfer", "pos", "other"]),
  label: optionalText(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
});

export const categoryNameSchema = z.string().trim().min(1, "Enter a category name.").max(80, "Keep the name under 80 characters.");
