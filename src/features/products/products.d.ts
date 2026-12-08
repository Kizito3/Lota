export {};

declare global {
  interface CreateProductBody {
    name: string;
    sellingPrice: string;
    costPrice?: string;
    openingQuantity?: string;
    lowStockThreshold?: string;
    unit?: string;
    sku?: string;
    barcode?: string;
    description?: string;
  }

  interface CreateProductParams {
    businessId: string;
    body: CreateProductBody;
  }

  /** Money and quantity fields are decimal strings, e.g. "9500.00" and "12.000". */
  interface CreatedProduct {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    unit: string;
    sellingPrice: string;
    costPrice: string;
    lowStockThreshold: string;
    stockQuantity: string;
    createdAt: string;
  }
}
