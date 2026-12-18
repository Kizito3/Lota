import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { startViewingUser, stopViewingUser, suspendUser, unsuspendUser } from "./client-safe";

export const useSuspendUser = () => {
  return useMutation<{ id: string }, ActionError, SuspendUserParams>({
    mutationFn: suspendUser,
    onSuccess: () => showSuccess("Account suspended"),
    onError: showActionError,
  });
};

export const useUnsuspendUser = () => {
  return useMutation<{ id: string }, ActionError, string>({
    mutationFn: unsuspendUser,
    onSuccess: () => showSuccess("Account restored"),
    onError: showActionError,
  });
};

export const useStartViewingUser = () => {
  return useMutation<{ href: string }, ActionError, string>({
    mutationFn: startViewingUser,
    // A full page load, so nothing cached for the admin's own account is reused.
    onSuccess: ({ href }) => window.location.assign(href),
    onError: showActionError,
  });
};

export const useStopViewingUser = (userId: string) => {
  return useMutation<void, Error, void>({
    mutationFn: stopViewingUser,
    onSuccess: () => window.location.assign(`/admin/users/${userId}`),
    onError: showActionError,
  });
};
