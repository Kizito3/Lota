"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcceptInvitation } from "@/features/team/mutations";

interface Props {
  token: string;
  businessName: string;
}

const AcceptInvitation = ({ token, businessName }: Props) => {
  const router = useRouter();
  const accept = useAcceptInvitation();

  return (
    <Button
      type="button"
      className="h-12 rounded-full text-base"
      disabled={accept.isPending}
      onClick={() =>
        accept.mutate(token, {
          onSuccess: ({ slug }) => {
            router.replace(`/app/${slug}/dashboard`);
            router.refresh();
          },
        })
      }
    >
      {accept.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      Join {businessName}
    </Button>
  );
};

export default AcceptInvitation;
