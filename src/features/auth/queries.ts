import { getCurrentUser } from "./api";
import { useQuery } from "@tanstack/react-query";

export const useGetCurrentUser = () => {
  return useQuery<CurrentUser>({
    queryKey: ["user"],
    queryFn: getCurrentUser,
  });
};
