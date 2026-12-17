import { useQuery } from "@tanstack/react-query";
import { loadPosData } from "./client-safe";

/** Products, stock and customers for the sale screen. Never reused from an earlier opening. */
export const usePosData = (businessId: string, enabled: boolean) => {
  return useQuery<PosData, Error>({
    queryKey: ["pos-data", businessId],
    queryFn: () => loadPosData(businessId),
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
};
