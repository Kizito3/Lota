import { z } from "zod";

/** Naira amount with at most 2 decimal places, passed to Postgres as a string (no floats). */
export const money = z
  .union([z.number(), z.string()])
  .transform((value) => String(value).trim())
  .refine((value) => /^\d{1,12}(\.\d{1,2})?$/.test(value), "Enter a valid amount (up to 2 decimal places).");

/** Stock quantity with at most 3 decimal places (goods sold by weight). */
export const quantity = z
  .union([z.number(), z.string()])
  .transform((value) => String(value).trim())
  .refine((value) => /^\d{1,9}(\.\d{1,3})?$/.test(value), "Enter a valid quantity (up to 3 decimal places).");

/** Nigerian phone number: 080..., 0703..., or +234... Spaces and dashes are removed. */
export const nigerianPhone = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .refine((value) => /^(\+?234|0)[789][01]\d{8}$/.test(value), "Enter a valid Nigerian phone number.");

/** Optional text that is trimmed, with empty strings stored as null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : null));
