"use client";

import { useRouter } from "next/navigation";
import ContactFormSheet from "@/components/ui/ContactFormSheet";
import { useCreateCustomer, useUpdateCustomer } from "@/features/customers/mutations";

interface Props {
  businessId: string;
  /** Present when editing. */
  customer?: Pick<CustomerDetail, "id" | "name" | "phone" | "email" | "address" | "notes">;
}

/** Add a customer, or edit one. */
const CustomerFormDialog = ({ businessId, customer }: Props) => {
  const router = useRouter();
  const create = useCreateCustomer();
  const update = useUpdateCustomer();

  return (
    <ContactFormSheet
      noun="customer"
      description="Only the name is required. A phone number lets you send receipts and reminders on WhatsApp."
      initial={customer}
      pending={create.isPending || update.isPending}
      onSave={(values, done) => {
        const body = { name: values.name, phone: values.phone, email: values.email, address: values.address, notes: values.notes };
        const handlers = {
          onSuccess: () => {
            done();
            router.refresh();
          },
        };
        if (customer) update.mutate({ businessId, customerId: customer.id, body }, handlers);
        else create.mutate({ businessId, body }, handlers);
      }}
    />
  );
};

export default CustomerFormDialog;
