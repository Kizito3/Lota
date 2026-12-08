import { auth } from "@/library/auth/server";

// Proxies the browser's auth requests (sign in, sign up, session) to Neon Auth.
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
