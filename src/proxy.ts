import type { NextRequest } from "next/server";
import { auth } from "@/library/auth/server";

const requireSession = auth.middleware({ loginUrl: "/login" });

export function proxy(request: NextRequest) {
  return requireSession(request);
}

/** Protected routes: signed-out visitors are sent to /login. */
export const config = {
  matcher: ["/app", "/app/:path*", "/onboarding", "/onboarding/:path*", "/admin", "/admin/:path*"],
};
