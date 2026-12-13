import "server-only";
import { z } from "zod";
import { money, optionalText, quantity } from "@/library/validation";

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "Enter the product name.").max(160),
  sellingPrice: money,
  costPrice: money.optional(),
  openingQuantity: quantity.optional(),
  lowStockThreshold: quantity.optional(),
  unit: optionalText(20),
  sku: optionalText(64),
  barcode: optionalText(64),
  description: optionalText(2000),
  categoryId: z.uuid().optional(),
  branchId: z.uuid().optional(),
});
