import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { acceptInvitation, changeMemberRole, inviteStaff, revokeInvitation, setMemberActive } from "./client-safe";

type Saved = { id: string };

export const useInviteStaff = () => {
  return useMutation<InviteLink, ActionError, InviteStaffParams>({
    mutationFn: inviteStaff,
    onError: showActionError,
  });
};

export const useRevokeInvitation = () => {
  return useMutation<Saved, ActionError, RevokeInvitationParams>({
    mutationFn: revokeInvitation,
    onSuccess: () => showSuccess("Invitation cancelled"),
    onError: showActionError,
  });
};

export const useChangeMemberRole = () => {
  return useMutation<Saved, ActionError, ChangeMemberRoleParams>({
    mutationFn: changeMemberRole,
    onSuccess: () => showSuccess("Role updated"),
    onError: showActionError,
  });
};

export const useSetMemberActive = () => {
  return useMutation<Saved, ActionError, SetMemberActiveParams>({
    mutationFn: setMemberActive,
    onSuccess: (_saved, variables) => showSuccess(variables.active ? "Access restored" : "Access switched off"),
    onError: showActionError,
  });
};

export const useAcceptInvitation = () => {
  return useMutation<{ slug: string }, ActionError, string>({
    mutationFn: acceptInvitation,
    onError: showActionError,
  });
};
