import "server-only";
import { cache } from "react";
import { getAccount } from "@/features/account/api";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";
import { fetchBusiness, requireMembership } from "./data";

/** A business the signed-in user belongs to. Throws if they are not a member. */
export const getBusiness = cache(async (businessId: string): Promise<Business> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    const role = await requireMembership(db, user.id, businessId);
    return fetchBusiness(db, businessId, role);
  });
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
