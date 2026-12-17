"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRevokeInvitation } from "@/features/team/mutations";

interface Props {
  businessId: string;
  invitationId: string;
  email: string;
}

const CancelInvitationButton = ({ businessId, invitationId, email }: Props) => {
  const router = useRouter();
  const revoke = useRevokeInvitation();

  return (
    <Button
      type="button"
      variant="ghost"
      className="h-11 rounded-full px-4 text-destructive"
      aria-label={`Cancel the invitation for ${email}`}
      disabled={revoke.isPending}
      onClick={() => revoke.mutate({ businessId, invitationId }, { onSuccess: () => router.refresh() })}
    >
      {revoke.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      Cancel
    </Button>
  );
};

export default CancelInvitationButton;
