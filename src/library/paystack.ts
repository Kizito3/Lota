import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "@/library/db/errors";

const API_URL = "https://api.paystack.co";

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new AppError("Online payments are not set up yet.");
  return key;
}

/** Paystack keeps test and live data apart, so ids saved from one mode must not be used in the other. */
export function paystackMode(): "test" | "live" {
  return secretKey().startsWith("sk_live") ? "live" : "test";
}

interface PaystackEnvelope<T> {
  status: boolean;
  message: string;
  data: T;
}

interface RequestInit {
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
}

/** One call to the Paystack API, returning its `data`. Failures become messages safe to show. */
export async function paystack<T>(path: string, { method = "GET", body }: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new AppError("We could not reach Paystack. Please try again.");
  }

  const json = (await response.json().catch(() => null)) as PaystackEnvelope<T> | null;
  if (!response.ok || !json?.status) {
    throw new AppError("Paystack could not complete that request. Please try again.");
  }
  return json.data;
}

/** True when `signature` is the HMAC-SHA512 of the raw request body made with our secret key. */
export function isValidPaystackSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
