import { unwrapAction } from "@/library/action-result";
import { createProductAction } from "./actions";

/** Browser-side wrapper around the product server action. A failed action throws an `ActionError`. */
export async function createProduct(params: CreateProductParams) {
  return unwrapAction(await createProductAction(params));
}
