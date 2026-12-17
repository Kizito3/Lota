"use client";

import { useRouter } from "next/navigation";
import PaymentSheet from "@/components/ui/PaymentSheet";
import { useRecordCustomerPayment } from "@/features/customers/mutations";
import { formatMoney } from "@/library/money";

interface Props {
  businessId: string;
  currency: string;
  customer: Pick<CustomerDetail, "id" | "name" | "outstandingBalance">;
}

/** Records a customer paying off some or all of what they owe. */
const RecordPaymentDialog = ({ businessId, currency, customer }: Props) => {
  const router = useRouter();
  const record = useRecordCustomerPayment();

  return (
    <PaymentSheet
      title={`Payment from ${customer.name}`}
      description={`They owe ${formatMoney(customer.outstandingBalance, currency)}. The oldest unpaid sales are settled first.`}
      triggerLabel="Record payment"
      owed={customer.outstandingBalance}
      limitMessage={`They only owe ${formatMoney(customer.outstandingBalance, currency)}. Enter that or less.`}
      pending={record.isPending}
      onRecord={(entry, done) =>
        record.mutate(
          { businessId, customerId: customer.id, ...entry },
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

export default RecordPaymentDialog;
