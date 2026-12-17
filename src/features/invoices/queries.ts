import { useQuery } from "@tanstack/react-query";
import { loadInvoiceFormData } from "./client-safe";

/** Products and customers for the new-invoice screen. Never reused from an earlier opening. */
export const useInvoiceFormData = (businessId: string, enabled: boolean) => {
  return useQuery<InvoiceFormData, Error>({
    queryKey: ["invoice-form-data", businessId],
    queryFn: () => loadInvoiceFormData(businessId),
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
};
