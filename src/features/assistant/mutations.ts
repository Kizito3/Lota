import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError } from "@/library/toast";
import { confirmProposal, sendAssistantMessage } from "./client-safe";

export const useSendAssistantMessage = () => {
  return useMutation<AssistantReply, ActionError, SendAssistantMessageParams>({
    mutationFn: sendAssistantMessage,
    onError: showActionError,
  });
};

export const useConfirmProposal = () => {
  return useMutation<ConfirmedProposal, ActionError, ConfirmProposalParams>({
    mutationFn: confirmProposal,
    onError: showActionError,
  });
};
