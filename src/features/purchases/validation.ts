import "server-only";
import { z } from "zod";
import { money, optionalText, quantity } from "@/library/validation";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

export const createPurchaseSchema = z.object({
  supplierId: z.uuid("Choose a supplier."),
  items: z
    .array(z.object({ productId: z.uuid(), quantity, unitCost: money }))
    .min(1, "Add at least one product.")
    .max(200, "An order can have up to 200 products."),
  expectedDate: z
    .union([z.literal(""), date])
    .optional()
    .transform((value) => value || null),
  notes: optionalText(500),
  receiveNow: z.boolean(),
});

export const receivePurchaseSchema = z.object({
  items: z
    .array(z.object({ itemId: z.uuid(), quantity }))
    .min(1, "Enter how much arrived.")
    .max(200)
    .optional(),
});
