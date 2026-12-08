import { HTTP_CLIENT } from "@/http/client";

const getCurrentUser = async () => {
  const res = await HTTP_CLIENT.get<{ data: CurrentUser }>("/auth/me", {
    cache: "no-store",
  });
  return res.data;
};

async function signUp(params: SignupParams) {
  const res = await HTTP_CLIENT.post("/auth/register", params);
  return res;
}

const login = async (params: LoginParams) => {
  const res = await HTTP_CLIENT.post("/auth/login", params);
  return res;
};

export { signUp, getCurrentUser, login };
