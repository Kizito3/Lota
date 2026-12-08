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

  /* navigation */
  interface DashboardNavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    roles: MemberRole[];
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
