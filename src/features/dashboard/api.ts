import { HTTP_SERVER } from "@/http/server";

export async function getDashboardSummary(businessId: string) {
  const res = await HTTP_SERVER.get<ApiResponse<DashboardSummary>>(
    `/businesses/${businessId}/dashboard/summary`,
    { cache: "no-store" },
  );
  return res.data;
}
