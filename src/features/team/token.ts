import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** A new random invitation token (shown once, in the link) and the hash that is stored. */
export function createInviteToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
