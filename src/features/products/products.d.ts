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
    categoryId?: string;
    imageUrl?: string;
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

  interface ProductCategory {
    id: string;
    name: string;
  }

  /** A product as shown in the inventory list. */
  interface ProductListItem {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    unit: string;
    imageUrl: string | null;
    sellingPrice: string;
    costPrice: string;
    lowStockThreshold: string;
    trackStock: boolean;
    stockQuantity: string;
    categoryId: string | null;
    categoryName: string | null;
  }

  /** What the list can be narrowed to: running low, or none left. */
  type StockFilter = "low" | "out";

  interface GetProductsParams {
    businessId: string;
    q?: string;
    categoryId?: string;
    stock?: StockFilter;
    page?: number;
  }

  interface ProductPage {
    products: ProductListItem[];
    page: number;
    pageCount: number;
    /** Products matching the current filters. */
    total: number;
  }

  /** Counts across the whole catalogue, for the summary cards. */
  interface InventorySummary {
    productCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    /** Stock valued at cost price, as a decimal string. */
    stockValue: string;
  }

  /** A product with everything the edit page needs. */
  interface ProductDetail extends ProductListItem {
    description: string | null;
    branchId: string;
    createdAt: string;
  }

  type StockMovementType =
    | "opening"
    | "purchase"
    | "sale"
    | "sale_reversal"
    | "adjustment_in"
    | "adjustment_out"
    | "transfer_in"
    | "transfer_out";

  interface StockMovement {
    id: string;
    type: StockMovementType;
    quantityChange: string;
    balanceAfter: string;
    reason: string | null;
    createdByName: string | null;
    createdAt: string;
  }

  interface UpdateProductBody {
    name: string;
    sellingPrice: string;
    costPrice?: string;
    lowStockThreshold?: string;
    unit?: string;
    sku?: string;
    barcode?: string;
    description?: string;
    categoryId?: string;
    imageUrl?: string;
  }

  interface UpdateProductParams {
    businessId: string;
    productId: string;
    body: UpdateProductBody;
  }

  interface ArchiveProductParams {
    businessId: string;
    productId: string;
  }

  type StockAdjustmentMode = "add" | "remove" | "set";

  interface AdjustStockParams {
    businessId: string;
    productId: string;
    mode: StockAdjustmentMode;
    quantity: string;
    reason?: string;
  }

  interface AdjustedStock {
    stockQuantity: string;
  }

  interface CreateCategoryParams {
    businessId: string;
    name: string;
  }

  interface ProductImageUploadParams {
    businessId: string;
    contentType: string;
    size: number;
  }

  /** Where the browser should PUT the file, and the address the image will have afterwards. */
  interface ProductImageUpload {
    uploadUrl: string;
    imageUrl: string;
  }
}
