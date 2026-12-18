import { unwrapAction } from "@/library/action-result";
import { confirmProposalAction, sendAssistantMessageAction } from "./actions";

/** Browser-side wrappers around the assistant server actions. A failed action throws an `ActionError`. */

export async function sendAssistantMessage(params: SendAssistantMessageParams) {
  return unwrapAction(await sendAssistantMessageAction(params));
}

export async function confirmProposal(params: ConfirmProposalParams) {
  return unwrapAction(await confirmProposalAction(params));
}
