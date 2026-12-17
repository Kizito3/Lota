import type { LucideIcon } from "lucide-react";

declare global {
  /* http */
  type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

  /** Every NaijaBiz API response is wrapped in this envelope. */
  type ApiResponse<T> = {
    success: boolean;
    message: string;
    data: T;
  };

  /* server actions */
  type ActionFieldError = { path: string; message: string };

  type ActionFailure = {
    success: false;
    message: string;
    errors?: ActionFieldError[];
  };

  /** What every server action returns: the data on success, a readable message on failure. */
  type ActionResult<T> = { success: true; data: T } | ActionFailure;

  /* navigation */
  interface DashboardNavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    roles: MemberRole[];
    /** The sidebar heading the item sits under. */
    group: "Workspace" | "Operations" | "Insights" | "Manage";
  }

  type RequestOptions<TBody = unknown> = {
    body?: TBody;
    headers?: HeadersInit;
    cache?: RequestCache;
    next?: NextFetchRequestConfig;
  };

  type ApiErrorResponse = {
    message?: string;
    error?: {
      message?: string;
    };
    errors?: { path: string; message: string }[];
  };

  /* toast */
  type ToastProps = {
    title: string;
    description?: string;
  };

  /* auth */
  interface SignupParams {
    email: string;
    phone: string;
    password: string;
    lastName: string;
    firstName: string;
  }

  /* user */
  interface CurrentUser {
    id: string;
    email: string;
    phone: string;
    createdAt: Date;
    updatedAt: Date;
    lastName: string;
    firstName: string;
  }

  interface LoginParams {
    email: string;
    password: string;
  }

  interface LoginResponse {
    token: string;
  }
}
