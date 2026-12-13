import "server-only";
import { z } from "zod";
import { nigerianPhone, optionalText } from "@/library/validation";

/**
 * What the server accepts. The form schemas in `schemas.ts` only help the user fix mistakes
 * early; these run on every request and are the ones that count.
 */

const BUSINESS_CATEGORIES = [
  "supermarket",
  "fashion",
  "electronics",
  "cosmetics",
  "wholesale",
  "general_retail",
  "other",
] as const satisfies readonly BusinessCategory[];

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2, "Enter your business name.").max(120),
  category: z.enum(BUSINESS_CATEGORIES, "Choose a business category."),
  phone: nigerianPhone,
  address: z.string().trim().min(5, "Enter your business address.").max(300),
  city: optionalText(80),
  state: optionalText(80),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Choose a currency.")
    .default("NGN"),
  email: z
    .union([z.email("Enter a valid email address."), z.literal("")])
    .optional()
    .transform((value) => (value ? value : null)),
});

export const updateBusinessSchema = createBusinessSchema
  .omit({ category: true, currency: true })
  .partial()
  .extend({
    category: z.enum(BUSINESS_CATEGORIES).optional(),
    allowNegativeStock: z.boolean().optional(),
  });
