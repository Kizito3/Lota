import { useMutation } from "@tanstack/react-query";
import type { ActionError } from "@/library/action-result";
import { showActionError, showSuccess } from "@/library/toast";
import { setMarketingOptIn } from "./client-safe";

export const useSetMarketingOptIn = () => {
  return useMutation<{ optIn: boolean }, ActionError, boolean>({
    mutationFn: setMarketingOptIn,
    onSuccess: ({ optIn }) => showSuccess(optIn ? "We will email you news and offers" : "You will not get marketing email"),
    onError: showActionError,
  });
};
