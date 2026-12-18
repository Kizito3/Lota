"use client";

import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ProposalState = "waiting" | "saving" | "saved" | "dismissed";

interface Props {
  proposal: AssistantProposal;
  state: ProposalState;
  onConfirm: () => void;
  onDismiss: () => void;
}

const HEADINGS: Record<ProposalTool, string> = {
  add_product: "New product",
  add_customer: "New customer",
  add_expense: "New expense",
};

/** A record the assistant prepared, shown for the user to check before anything is saved. */
const ProposalCard = ({ proposal, state, onConfirm, onDismiss }: Props) => (
  <article className="grid gap-3 rounded-xl border bg-card p-4 text-sm">
    <div>
      <p className="text-xs font-semibold text-muted-foreground">{HEADINGS[proposal.tool]}</p>
      <h3 className="break-words text-base font-semibold">{proposal.title}</h3>
    </div>
    {proposal.lines.length > 0 ? (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
        {proposal.lines.map((line) => (
          <div key={line.label} className="contents">
            <dt className="text-muted-foreground">{line.label}</dt>
            <dd className="break-words text-right font-medium tabular-nums">{line.value}</dd>
          </div>
        ))}
      </dl>
    ) : null}
    {state === "saved" ? (
      <p className="flex items-center gap-2 font-medium text-primary">
        <Check className="size-4" aria-hidden="true" /> Saved
      </p>
    ) : state === "dismissed" ? (
      <p className="text-muted-foreground">Not saved</p>
    ) : (
      <div className="flex gap-2">
        <Button type="button" className="h-10 flex-1 rounded-full" disabled={state === "saving"} onClick={onConfirm}>
          {state === "saving" ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Confirm
        </Button>
        <Button type="button" variant="outline" className="h-10 rounded-full" disabled={state === "saving"} onClick={onDismiss}>
          Cancel
        </Button>
      </div>
    )}
  </article>
);

export default ProposalCard;
