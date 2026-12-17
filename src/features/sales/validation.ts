import "server-only";
import { z } from "zod";
import { money, optionalText, quantity } from "@/library/validation";

const payment = z.object({
  method: z.enum(["cash", "bank_transfer", "pos", "other"]),
  amount: money,
  label: optionalText(60),
  reference: optionalText(120),
});

export const createSaleSchema = z.object({
  customerId: z.uuid().optional(),
  items: z
    .array(z.object({ productId: z.uuid(), quantity }))
    .min(1, "Add at least one product to the sale.")
    .max(200, "A sale can have up to 200 different products."),
  payments: z.array(payment).max(6, "Use up to 6 payments."),
  discount: money.optional(),
  notes: optionalText(500),
});

export const voidSaleSchema = z.object({
  reason: z.string().trim().min(1, "Say why the sale is being cancelled.").max(200, "Keep the reason under 200 characters."),
});
