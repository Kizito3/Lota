"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeleteExpense } from "@/features/expenses/mutations";

interface Props {
  businessId: string;
  expenseId: string;
  description: string;
}

/** Deletes an expense after a second click. The change is kept in the audit log. */
const DeleteExpenseButton = ({ businessId, expenseId, description }: Props) => {
  const router = useRouter();
  const remove = useDeleteExpense();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" size="icon" className="size-10 text-destructive" aria-label={`Delete ${description}`} onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
      </Button>
    );
  }

  return (
    <span className="flex items-center gap-1" role="group" aria-label={`Delete ${description}?`}>
      <Button
        type="button"
        variant="destructive"
        size="icon"
        className="size-10"
        aria-label="Yes, delete"
        disabled={remove.isPending}
        onClick={() =>
          remove.mutate(
            { businessId, expenseId },
            { onSuccess: () => router.refresh(), onError: () => setConfirming(false) },
          )
        }
      >
        {remove.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="Keep it" onClick={() => setConfirming(false)}>
        <X aria-hidden="true" />
      </Button>
    </span>
  );
};

export default DeleteExpenseButton;
