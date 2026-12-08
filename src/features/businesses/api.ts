import { cache } from "react";
import { HTTP_SERVER } from "@/http/server";
import { getAccount } from "@/features/account/api";

export const getBusiness = cache(async (businessId: string) => {
  const res = await HTTP_SERVER.get<ApiResponse<Business>>(`/businesses/${businessId}`, {
    cache: "no-store",
  });
  return res.data;
});

/**
 * Resolves a dashboard URL slug to the business, using the signed-in user's memberships.
 * Returns null when the user is not a member of a business with that slug.
 */
export const getBusinessBySlug = cache(async (slug: string) => {
  const account = await getAccount();
  const membership = account.businesses.find((business) => business.slug === slug);
  if (!membership) return null;
  return getBusiness(membership.id);
});
