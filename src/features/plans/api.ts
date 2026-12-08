import { HTTP_SERVER } from "@/http/server";

/** Public subscription plans, cheapest first. Shared by everyone, so cached for 5 minutes. */
export async function getPlans() {
  const res = await HTTP_SERVER.get<ApiResponse<Plan[]>>("/plans", {
    next: { revalidate: 300 },
  });
  return res.data;
}
