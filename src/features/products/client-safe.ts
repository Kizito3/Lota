import { HTTP_CLIENT } from "@/http/client";
import { getBrowserAuthHeaders } from "@/library/auth/client";

export async function createProduct({ businessId, body }: CreateProductParams) {
  const res = await HTTP_CLIENT.post<ApiResponse<CreatedProduct>, CreateProductBody>(
    `/businesses/${businessId}/products`,
    body,
    { headers: await getBrowserAuthHeaders() },
  );
  return res.data;
}
