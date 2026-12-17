"use client";

import { useRouter } from "next/navigation";
import ConfirmRemoveButton from "@/components/ui/ConfirmRemoveButton";
import { useArchiveSupplier } from "@/features/suppliers/mutations";

interface Props {
  businessId: string;
  supplierId: string;
  name: string;
  redirectTo: string;
}

/** Removes a supplier from the lists. Old orders keep the name. */
const ArchiveSupplierButton = ({ businessId, supplierId, name, redirectTo }: Props) => {
  const router = useRouter();
  const archive = useArchiveSupplier();

  return (
    <ConfirmRemoveButton
      name={name}
      pending={archive.isPending}
      onConfirm={(failed) => archive.mutate({ businessId, supplierId }, { onSuccess: () => router.push(redirectTo), onError: failed })}
    />
  );
};

export default ArchiveSupplierButton;
