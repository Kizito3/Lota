"use client";

import { useRouter } from "next/navigation";
import ContactFormSheet from "@/components/ui/ContactFormSheet";
import { useCreateSupplier, useUpdateSupplier } from "@/features/suppliers/mutations";

interface Props {
  businessId: string;
  /** Present when editing. */
  supplier?: Pick<SupplierDetail, "id" | "name" | "contactName" | "phone" | "email" | "address" | "notes">;
}

/** Add a supplier, or edit one. */
const SupplierFormDialog = ({ businessId, supplier }: Props) => {
  const router = useRouter();
  const create = useCreateSupplier();
  const update = useUpdateSupplier();

  return (
    <ContactFormSheet
      noun="supplier"
      description="Only the name is required. A phone number lets you send orders on WhatsApp."
      withContactName
      initial={supplier}
      pending={create.isPending || update.isPending}
      onSave={(values, done) => {
        const body = {
          name: values.name,
          contactName: values.contactName,
          phone: values.phone,
          email: values.email,
          address: values.address,
          notes: values.notes,
        };
        const handlers = {
          onSuccess: () => {
            done();
            router.refresh();
          },
        };
        if (supplier) update.mutate({ businessId, supplierId: supplier.id, body }, handlers);
        else create.mutate({ businessId, body }, handlers);
      }}
    />
  );
};

export default SupplierFormDialog;
