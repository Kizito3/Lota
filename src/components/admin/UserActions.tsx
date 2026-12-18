"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import FormField from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/textarea";
import { useStartViewingUser, useSuspendUser, useUnsuspendUser } from "@/features/admin/mutations";

interface Props {
  userId: string;
  suspended: boolean;
  /** False when they have no finished business to look at. */
  canView: boolean;
}

const UserActions = ({ userId, suspended, canView }: Props) => {
  const router = useRouter();
  const view = useStartViewingUser();
  const suspend = useSuspendUser();
  const unsuspend = useUnsuspendUser();
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <Button type="button" className="h-11 rounded-full px-5" disabled={!canView || view.isPending} onClick={() => view.mutate(userId)}>
          {view.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Eye aria-hidden="true" />}
          View their dashboard
        </Button>
        {suspended ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full px-5"
            disabled={unsuspend.isPending}
            onClick={() => unsuspend.mutate(userId, { onSuccess: () => router.refresh() })}
          >
            Restore account
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full px-5"
            aria-expanded={confirming}
            onClick={() => setConfirming(!confirming)}
          >
            Suspend account
          </Button>
        )}
      </div>

      {confirming && !suspended ? (
        <form
          className="grid gap-3 rounded-2xl border border-destructive/40 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            suspend.mutate(
              { userId, reason },
              {
                onSuccess: () => {
                  setConfirming(false);
                  setReason("");
                  router.refresh();
                },
              },
            );
          }}
        >
          <p className="text-sm text-muted-foreground">
            They are locked out, their own businesses are frozen for staff too, and their invoice links stop working.
            This does not cancel a paid subscription: cancel that in Paystack.
          </p>
          <FormField id="reason" label="Reason" hint="The person will see this.">
            <Textarea id="reason" rows={3} required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
          </FormField>
          <Button type="submit" variant="destructive" className="h-11 w-fit rounded-full px-5" disabled={suspend.isPending}>
            Confirm suspension
          </Button>
        </form>
      ) : null}
    </div>
  );
};

export default UserActions;
