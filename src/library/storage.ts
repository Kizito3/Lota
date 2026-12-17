import "server-only";
import { createHash, createHmac } from "node:crypto";

/**
 * Cloudflare R2 file storage over its S3-compatible API. Requests are signed here with AWS
 * Signature V4, so no SDK is needed. The browser uploads straight to R2 with a short-lived
 * signed URL; the server only decides who may upload what, and where it goes.
 */

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const REGION = "auto";
const SERVICE = "s3";
const EMPTY_HASH = createHash("sha256").update("").digest("hex");

function config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    throw new Error("R2 storage is not configured. Set the R2_* variables in .env.");
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl, host: `${accountId}.r2.cloudflarestorage.com` };
}

const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** RFC 3986 encoding, as S3 signing requires (`encodeURIComponent` leaves `!'()*` alone). */
const encode = (value: string) =>
  encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

function signingKey(secret: string, date: string) {
  return hmac(hmac(hmac(hmac(`AWS4${secret}`, date), REGION), SERVICE), "aws4_request");
}

function timestamps() {
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate, date: amzDate.slice(0, 8) };
}

const objectPath = (bucket: string, key: string) => `/${bucket}/${key.split("/").map(encode).join("/")}`;

/** The public address of an object. */
export function publicUrlFor(key: string) {
  return `${config().publicUrl}/${key}`;
}

/** The object key behind one of our public URLs, or null for any other address. */
export function keyFromPublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const prefix = `${config().publicUrl}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

/** A URL the browser can PUT one file to, valid for five minutes, for exactly this type and size. */
export function createUploadUrl({ key, contentType, contentLength }: { key: string; contentType: string; contentLength: number }) {
  const { accessKeyId, secretAccessKey, bucket, host } = config();
  const { amzDate, date } = timestamps();
  const scope = `${date}/${REGION}/${SERVICE}/aws4_request`;
  const signedHeaders = "content-length;content-type;host";

  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": "300",
    "X-Amz-SignedHeaders": signedHeaders,
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((name) => `${encode(name)}=${encode(query[name])}`)
    .join("&");

  const path = objectPath(bucket, key);
  const canonicalRequest = [
    "PUT",
    path,
    canonicalQuery,
    `content-length:${contentLength}\ncontent-type:${contentType}\nhost:${host}\n`,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const signature = hmac(signingKey(secretAccessKey, date), stringToSign).toString("hex");

  return `https://${host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/** Removes an object. Used to clean up replaced or deleted images; a missing object is fine. */
export async function deleteObject(key: string) {
  const { accessKeyId, secretAccessKey, bucket, host } = config();
  const { amzDate, date } = timestamps();
  const scope = `${date}/${REGION}/${SERVICE}/aws4_request`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const path = objectPath(bucket, key);

  const canonicalRequest = [
    "DELETE",
    path,
    "",
    `host:${host}\nx-amz-content-sha256:${EMPTY_HASH}\nx-amz-date:${amzDate}\n`,
    signedHeaders,
    EMPTY_HASH,
  ].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const signature = hmac(signingKey(secretAccessKey, date), stringToSign).toString("hex");

  const response = await fetch(`https://${host}${path}`, {
    method: "DELETE",
    headers: {
      "x-amz-content-sha256": EMPTY_HASH,
      "x-amz-date": amzDate,
      authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Could not delete ${key} from storage (${response.status}).`);
  }
}
