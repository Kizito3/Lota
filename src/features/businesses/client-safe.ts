import { HTTP_CLIENT } from "@/http/client";
import { getBrowserAuthHeaders } from "@/library/auth/client";

export async function createBusiness(body: CreateBusinessBody) {
  const res = await HTTP_CLIENT.post<ApiResponse<Business>, CreateBusinessBody>("/businesses", body, {
    headers: await getBrowserAuthHeaders(),
  });
  return res.data;
}

export async function updateBusiness({ businessId, body }: UpdateBusinessParams) {
  const res = await HTTP_CLIENT.patch<ApiResponse<Business>, UpdateBusinessBody>(
    `/businesses/${businessId}`,
    body,
    { headers: await getBrowserAuthHeaders() },
  );
  return res.data;
}

export async function completeOnboarding(businessId: string) {
  const res = await HTTP_CLIENT.post<ApiResponse<Business>>(
    `/businesses/${businessId}/onboarding/complete`,
    {},
    { headers: await getBrowserAuthHeaders() },
  );
  return res.data;
}
