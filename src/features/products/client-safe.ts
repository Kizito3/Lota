import { unwrapAction } from "@/library/action-result";
import {
  adjustStockAction,
  archiveProductAction,
  createCategoryAction,
  createProductAction,
  createProductImageUploadAction,
  updateProductAction,
} from "./actions";

/** Browser-side wrappers around the product server actions. A failed action throws an `ActionError`. */

export async function createProduct(params: CreateProductParams) {
  return unwrapAction(await createProductAction(params));
}

export async function updateProduct(params: UpdateProductParams) {
  return unwrapAction(await updateProductAction(params));
}

export async function archiveProduct(params: ArchiveProductParams) {
  return unwrapAction(await archiveProductAction(params));
}

export async function adjustStock(params: AdjustStockParams) {
  return unwrapAction(await adjustStockAction(params));
}

export async function createCategory(params: CreateCategoryParams) {
  return unwrapAction(await createCategoryAction(params));
}

/** Uploads a photo: asks the server for a signed address, then sends the file straight to storage. */
export async function uploadProductImage(businessId: string, file: File): Promise<string> {
  const { uploadUrl, imageUrl } = unwrapAction(
    await createProductImageUploadAction({ businessId, contentType: file.type, size: file.size }),
  );
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error("The image could not be uploaded. Please try again.");
  return imageUrl;
}
