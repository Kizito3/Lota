"use client";

import { useRouter } from "next/navigation";
import ConfirmRemoveButton from "@/components/ui/ConfirmRemoveButton";
import { useArchiveCustomer } from "@/features/customers/mutations";

interface Props {
  businessId: string;
  customerId: string;
  name: string;
  redirectTo: string;
}

/** Removes a customer from the lists. Their old sales keep the name. */
const ArchiveCustomerButton = ({ businessId, customerId, name, redirectTo }: Props) => {
  const router = useRouter();
  const archive = useArchiveCustomer();

  return (
    <ConfirmRemoveButton
      name={name}
      pending={archive.isPending}
      onConfirm={(failed) => archive.mutate({ businessId, customerId }, { onSuccess: () => router.push(redirectTo), onError: failed })}
    />
  );
};

export default ArchiveCustomerButton;
