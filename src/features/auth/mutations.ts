import { login } from "./api";
import { toast } from "sonner";
import { HttpError } from "@/http/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** useMutation<responseType, errorType, paramsType> */

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, HttpError, LoginParams>({
    mutationFn: login,

    onSuccess: () => {
      toast.success("Login Success");
      queryClient.invalidateQueries({
        queryKey: ["user"],
      });
    },

    onError: (error) => {
      const errorData = error.data as ApiErrorResponse;
      const msg =
        errorData?.message ??
        errorData?.error?.message ??
        error.message ??
        "An error occurred";

      toast.error(msg);
    },
  });
};
