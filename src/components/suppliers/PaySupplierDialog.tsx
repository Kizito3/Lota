"use client";

import { useRouter } from "next/navigation";
import PaymentSheet from "@/components/ui/PaymentSheet";
import { useRecordSupplierPayment } from "@/features/suppliers/mutations";
import { formatMoney } from "@/library/money";

interface Props {
  businessId: string;
  currency: string;
  supplier: Pick<SupplierDetail, "id" | "name" | "outstandingBalance">;
}

/** Records a payment to a supplier. */
const PaySupplierDialog = ({ businessId, currency, supplier }: Props) => {
  const router = useRouter();
  const record = useRecordSupplierPayment();

  return (
    <PaymentSheet
      title={`Pay ${supplier.name}`}
      description={`You owe them ${formatMoney(supplier.outstandingBalance, currency)}. The oldest delivered orders are settled first.`}
      triggerLabel="Pay supplier"
      owed={supplier.outstandingBalance}
      limitMessage={`You only owe ${formatMoney(supplier.outstandingBalance, currency)}. Enter that or less.`}
      pending={record.isPending}
      onRecord={(entry, done) =>
        record.mutate(
          { businessId, supplierId: supplier.id, ...entry },
          {
            onSuccess: () => {
              done();
              router.refresh();
            },
          },
        )
      }
    />
  );
};

export default PaySupplierDialog;
