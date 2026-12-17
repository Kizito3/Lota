"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  /** Who or what is being removed, for the question and screen readers. */
  name: string;
  pending: boolean;
  /** Does the removal. Call `failed` if it did not work so the button resets. */
  onConfirm: (failed: () => void) => void;
}

/** A "Remove" button that asks once more before doing it. */
const ConfirmRemoveButton = ({ name, pending, onConfirm }: Props) => {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" className="h-11 rounded-full px-5 text-destructive" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
        Remove
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Remove ${name}`}>
      <span className="text-sm">Remove {name}?</span>
      <Button type="button" variant="destructive" className="h-11 rounded-full" disabled={pending} onClick={() => onConfirm(() => setConfirming(false))}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Yes, remove
      </Button>
      <Button type="button" variant="ghost" className="h-11 rounded-full" onClick={() => setConfirming(false)}>
        Keep
      </Button>
    </div>
  );
};

export default ConfirmRemoveButton;
