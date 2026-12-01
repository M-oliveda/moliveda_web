import type { AppEnv } from "@/lib/env";

/** Bucket for requests whose address is unknown (local runs without the gate). */
export const UNKNOWN_CLIENT_IP = "unknown";

const CF_CONNECTING_IP = "cf-connecting-ip";
const X_REAL_IP = "x-real-ip";

/**
 * The visitor's address for rate limiting (MASTERPLAN 4.8). Production trusts
 * `CF-Connecting-IP`, because the origin guard has already refused anything
 * that did not come through Cloudflare. Behind the gate, NGINX sets
 * `X-Real-IP` from the rightmost `X-Forwarded-For` entry. `X-Forwarded-For`
 * itself is never read: its earlier entries are client-controlled.
 */
export function getClientIp(headers: Headers, appEnv: AppEnv): string {
  const header = appEnv === "production" ? CF_CONNECTING_IP : X_REAL_IP;
  const value = headers.get(header)?.trim();
  return value === undefined || value === "" ? UNKNOWN_CLIENT_IP : value;
}
