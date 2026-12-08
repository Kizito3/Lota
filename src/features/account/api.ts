import { cache } from "react";
import { HTTP_SERVER } from "@/http/server";

/** The signed-in user's profile and the businesses they belong to. Creates the profile on first call. */
export const getAccount = cache(async () => {
  const res = await HTTP_SERVER.get<ApiResponse<Account>>("/me", {
    cache: "no-store",
  });
  return res.data;
});
