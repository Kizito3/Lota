"use client";

import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStopViewingUser } from "@/features/admin/mutations";

interface Props {
  userId: string;
  email: string;
}

/** Shown across the dashboard while a super admin is looking at someone else's account. */
const ViewAsBanner = ({ userId, email }: Props) => {
  const stop = useStopViewingUser(userId);

  return (
    <div role="status" className="flex flex-wrap items-center gap-3 bg-foreground px-4 py-2 text-sm text-background sm:px-8 print:hidden">
      <Eye className="size-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        Viewing <span className="font-semibold break-all">{email}</span> — read-only
      </p>
      <Button type="button" size="sm" variant="secondary" disabled={stop.isPending} onClick={() => stop.mutate()}>
        Exit
      </Button>
    </div>
  );
};

export default ViewAsBanner;
