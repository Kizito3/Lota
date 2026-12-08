import { z } from "zod";

const moneyField = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, `Enter the ${label} as an amount, e.g. 2500 or 2500.50.`);

const quantityField = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,9}(\.\d{1,3})?$/, `Enter the ${label} as a number.`);

export const firstProductSchema = z.object({
  name: z.string().trim().min(1, "Enter the product name.").max(160),
  sellingPrice: moneyField("selling price"),
  costPrice: z.union([moneyField("cost price"), z.literal("")]),
  openingQuantity: z.union([quantityField("quantity in stock"), z.literal("")]),
  lowStockThreshold: z.union([quantityField("low-stock level"), z.literal("")]),
});

export type FirstProductValues = z.infer<typeof firstProductSchema>;
