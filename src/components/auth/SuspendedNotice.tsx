"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/library/auth/client";
import { showError } from "@/library/toast";

interface Props {
  reason: string;
  contactEmail?: string;
}

const SuspendedNotice = ({ reason, contactEmail }: Props) => {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      setSigningOut(false);
      showError("We couldn't sign you out. Please try again.");
      return;
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="grid gap-4">
      <h1 className="font-display text-4xl tracking-tight">Account suspended</h1>
      <p className="text-sm text-muted-foreground">Reason: {reason}</p>
      {contactEmail ? (
        <p className="text-sm text-muted-foreground">
          If you think this is a mistake, write to{" "}
          <a href={`mailto:${contactEmail}`} className="font-medium text-primary underline underline-offset-4">
            {contactEmail}
          </a>
          .
        </p>
      ) : null}
      <Button type="button" variant="outline" className="h-11 w-fit rounded-full px-5" disabled={signingOut} onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
};

export default SuspendedNotice;
