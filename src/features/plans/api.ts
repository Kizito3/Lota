import "server-only";
import { unstable_cache } from "next/cache";
import { queryPublic } from "@/library/db/pool";

/** Public subscription plans, cheapest first. Shared by everyone, so cached for 5 minutes. */
export const getPlans = unstable_cache(
  async (): Promise<Plan[]> =>
    queryPublic<Plan>(
      `select code, name, price_monthly as "priceMonthly",
              price_biannual as "priceBiannual", price_annual as "priceAnnual", max_branches as "maxBranches",
              max_products as "maxProducts", max_customers as "maxCustomers", max_staff as "maxStaff", features
       from plans where is_active order by sort_order`,
    ),
  ["plans"],
  { revalidate: 300 },
);
