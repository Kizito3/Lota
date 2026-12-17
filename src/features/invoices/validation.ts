import "server-only";
import { z } from "zod";
import { money, optionalText, quantity } from "@/library/validation";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

export const invoiceSchema = z.object({
  customerId: z.uuid("Choose a customer."),
  items: z
    .array(
      z.object({
        productId: z
          .union([z.literal(""), z.uuid()])
          .optional()
          .transform((value) => value || null),
        description: z.string().trim().min(1, "Describe each item.").max(300, "Keep each description under 300 characters."),
        quantity,
        unitPrice: money,
      }),
    )
    .min(1, "Add at least one item.")
    .max(200, "An invoice can have up to 200 items."),
  discount: z
    .union([z.literal(""), money])
    .optional()
    .transform((value) => value || "0"),
  taxRate: z
    .union([z.literal(""), z.string().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter the tax rate, e.g. 7.5.")])
    .optional()
    .transform((value) => value || "0"),
  issueDate: date,
  dueDate: date,
  notes: optionalText(1000),
  terms: optionalText(1000),
});

export const invoicePaymentSchema = z.object({
  method: z.enum(["cash", "bank_transfer", "pos", "other"]),
  amount: money,
  label: optionalText(60),
  reference: optionalText(120),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(1, "Say why the invoice is being cancelled.").max(200, "Keep the reason under 200 characters."),
});
