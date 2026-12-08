import { z } from "zod";

// Mirrors the API's validation so mistakes show next to the field before a request is sent.
// The API validates again; these rules are for the user's convenience, not for security.

const CATEGORY_VALUES = [
  "supermarket",
  "fashion",
  "electronics",
  "cosmetics",
  "wholesale",
  "general_retail",
  "other",
] as const satisfies readonly BusinessCategory[];

export const nigerianPhoneSchema = z
  .string()
  .trim()
  .refine(
    (value) => /^(\+?234|0)[789][01]\d{8}$/.test(value.replace(/[\s-]/g, "")),
    "Enter a valid Nigerian phone number, e.g. 0803 123 4567.",
  );

export const businessDetailsSchema = z.object({
  name: z.string().trim().min(2, "Enter your business name.").max(120),
  category: z.enum(CATEGORY_VALUES, "Choose the kind of business you run."),
});

export const businessContactSchema = z.object({
  phone: nigerianPhoneSchema,
  address: z.string().trim().min(5, "Enter your shop or office address.").max(300),
  city: z.string().trim().max(80),
  state: z.string().trim().max(80),
  currency: z.string().regex(/^[A-Z]{3}$/, "Choose a currency."),
});

export const businessSettingsSchema = businessDetailsSchema.extend({
  phone: nigerianPhoneSchema,
  address: businessContactSchema.shape.address,
  city: businessContactSchema.shape.city,
  state: businessContactSchema.shape.state,
  email: z.union([z.email("Enter a valid email address."), z.literal("")]),
  allowNegativeStock: z.boolean(),
});

export type BusinessDetailsValues = z.infer<typeof businessDetailsSchema>;
export type BusinessContactValues = z.infer<typeof businessContactSchema>;
export type BusinessSettingsValues = z.infer<typeof businessSettingsSchema>;
