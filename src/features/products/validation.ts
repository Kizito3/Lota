import "server-only";
import { z } from "zod";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/library/storage";
import { money, optionalText, quantity } from "@/library/validation";

const productFields = {
  name: z.string().trim().min(1, "Enter the product name.").max(160),
  sellingPrice: money,
  costPrice: money.optional(),
  lowStockThreshold: quantity.optional(),
  unit: optionalText(20),
  sku: optionalText(64),
  barcode: optionalText(64),
  description: optionalText(2000),
  categoryId: z.uuid().optional(),
  imageUrl: z.url().max(500).optional(),
};

export const createProductSchema = z.object({
  ...productFields,
  openingQuantity: quantity.optional(),
  branchId: z.uuid().optional(),
});

export const updateProductSchema = z.object(productFields);

export const adjustStockSchema = z.object({
  mode: z.enum(["add", "remove", "set"]),
  quantity,
  reason: optionalText(200),
});

export const categoryNameSchema = z.string().trim().min(1, "Enter a category name.").max(80, "Keep the name under 80 characters.");

export const imageUploadSchema = z.object({
  contentType: z.string().refine((type) => type in IMAGE_TYPES, "Choose a JPEG, PNG or WebP image."),
  size: z
    .number()
    .int()
    .positive("The image is empty.")
    .max(MAX_IMAGE_BYTES, `Choose an image under ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`),
});
