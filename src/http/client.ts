const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export class HttpError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.data = data;
  }
}
const isDev = process.env.NODE_ENV === "development";

async function request<TResponse, TBody = unknown>(
  method: HttpMethod,
  path: string,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const url = `${BASE_URL}${path}`;

  let token: string | null = null;

  // only browser
  if (typeof window !== "undefined") {
    token = localStorage.getItem("accessToken");
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
    ...options.headers,
  };

  // REQUEST LOGGER
  if (isDev) {
    console.log("%c[API REQUEST]", "color:#00bcd4;font-weight:bold", {
      method,
      url,
      body: options.body,
      headers,
      cache: options.cache,
      next: options.next,
    });
  }

  const startedAt = Date.now();

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: options.cache,
      next: options.next,
    });

    const duration = Date.now() - startedAt;

    const contentType = response.headers.get("content-type");

    const data = contentType?.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      //ERROR LOGGER
      if (isDev) {
        console.log(
          "%c[API RESPONSE ERROR]",
          "color:#ff5722;font-weight:bold",
          {
            method,
            url,
            status: response.status,
            duration: `${duration}ms`,
            data,
          },
        );
      }
      throw new HttpError("Request failed", response.status, data);
    }

    // RESPONSE LOGGER
    if (isDev) {
      console.log("%c[API RESPONSE]", "color:#4caf50;font-weight:bold", {
        method,
        url,
        status: response.status,
        duration: `${duration}ms`,
        data,
      });
    }

    return data as TResponse;
  } catch (error) {
    throw error;
  }
}

const HTTP_CLIENT = {
  get<TResponse>(path: string, options?: RequestOptions) {
    return request<TResponse>("GET", path, options);
  },

  post<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions<TBody>,
  ) {
    return request<TResponse, TBody>("POST", path, {
      ...options,
      body,
    });
  },

  put<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions<TBody>,
  ) {
    return request<TResponse, TBody>("PUT", path, {
      ...options,
      body,
    });
  },

  patch<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions<TBody>,
  ) {
    return request<TResponse, TBody>("PATCH", path, {
      ...options,
      body,
    });
  },

  delete<TResponse>(path: string, options?: RequestOptions) {
    return request<TResponse>("DELETE", path, options);
  },
};

export { HTTP_CLIENT };
