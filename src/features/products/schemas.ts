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

const optional = (schema: z.ZodString) => z.union([schema, z.literal("")]);

export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Enter the product name.").max(160, "Keep the name under 160 characters."),
  categoryId: z.string(),
  sellingPrice: moneyField("selling price"),
  costPrice: optional(moneyField("cost price")),
  openingQuantity: optional(quantityField("quantity in stock")),
  lowStockThreshold: optional(quantityField("low-stock level")),
  unit: z.string().trim().max(20, "Keep the unit under 20 characters."),
  sku: z.string().trim().max(64, "Keep the SKU under 64 characters."),
  barcode: z.string().trim().max(64, "Keep the barcode under 64 characters."),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters."),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const stockAdjustmentSchema = z.object({
  quantity: quantityField("quantity"),
  reason: z.string().trim().max(200, "Keep the reason under 200 characters."),
});

export type StockAdjustmentValues = z.infer<typeof stockAdjustmentSchema>;
