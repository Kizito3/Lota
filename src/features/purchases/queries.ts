import { useQuery } from "@tanstack/react-query";
import { loadPurchaseFormData } from "./client-safe";

/** Products and suppliers for the new-purchase screen. Never reused from an earlier opening. */
export const usePurchaseFormData = (businessId: string, enabled: boolean) => {
  return useQuery<PurchaseFormData, Error>({
    queryKey: ["purchase-form-data", businessId],
    queryFn: () => loadPurchaseFormData(businessId),
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
};
