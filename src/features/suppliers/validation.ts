import "server-only";
import { z } from "zod";
import { money, nigerianPhone, optionalText } from "@/library/validation";

export const supplierSchema = z.object({
  name: z.string().trim().min(1, "Enter the supplier's name.").max(120, "Keep the name under 120 characters."),
  contactName: optionalText(120),
  phone: z
    .union([z.literal(""), nigerianPhone])
    .optional()
    .transform((value) => value || null),
  email: z
    .union([z.literal(""), z.email("Enter a valid email address.")])
    .optional()
    .transform((value) => value || null),
  address: optionalText(300),
  notes: optionalText(1000),
});

export const supplierPaymentSchema = z.object({
  method: z.enum(["cash", "bank_transfer", "pos", "other"]),
  amount: money,
  label: optionalText(60),
  reference: optionalText(120),
});
