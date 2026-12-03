import "server-only";

import { TURNSTILE_ACTION } from "@/features/contact/turnstile/turnstile-action";
import { z } from "@/lib/zod";

/** Cloudflare's siteverify endpoint (developers.cloudflare.com/turnstile). */
export const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** MASTERPLAN 4.5: 5 s, then the API answers `503` (fail closed). */
export const TURNSTILE_TIMEOUT_MS = 5_000;

const SITEVERIFY_RESPONSE = z.object({
  success: z.boolean(),
  hostname: z.string().optional(),
  action: z.string().optional(),
  "error-codes": z.array(z.string()).default([]),
});

export type TurnstileOutcome =
  | { readonly outcome: "valid" }
  | { readonly outcome: "rejected"; readonly codes: readonly string[] }
  | { readonly outcome: "unavailable" };

export interface ITurnstileCheck {
  readonly token: string;
  readonly remoteIp: string | undefined;
  readonly idempotencyKey: string;
}

export interface ITurnstileVerifier {
  verify(check: ITurnstileCheck): Promise<TurnstileOutcome>;
}

export interface ITurnstileOptions {
  readonly secret: string;
  /**
   * Hostname the token must come from. `undefined` skips the hostname and
   * action checks: Cloudflare's test keys (local runs) do not return the
   * site's values.
   */
  readonly expectedHostname: string | undefined;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
}

/** Server-side Turnstile check (MASTERPLAN 4.5, step 8). */
export function createTurnstileVerifier(
  options: ITurnstileOptions
): ITurnstileVerifier {
  // Resolved per call, so instrumentation that wraps `fetch` later still sees it.
  const fetchImpl: typeof fetch =
    options.fetch ?? ((...args) => fetch(...args));
  const timeoutMs = options.timeoutMs ?? TURNSTILE_TIMEOUT_MS;

  return {
    async verify(check) {
      let body: unknown;
      try {
        const response = await fetchImpl(SITEVERIFY_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            secret: options.secret,
            response: check.token,
            idempotency_key: check.idempotencyKey,
            ...(check.remoteIp === undefined
              ? {}
              : { remoteip: check.remoteIp }),
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) {
          return { outcome: "unavailable" };
        }
        body = await response.json();
      } catch {
        return { outcome: "unavailable" };
      }

      const result = SITEVERIFY_RESPONSE.safeParse(body);
      if (!result.success) {
        return { outcome: "unavailable" };
      }
      const verdict = result.data;
      if (!verdict.success) {
        return { outcome: "rejected", codes: verdict["error-codes"] };
      }
      if (options.expectedHostname !== undefined) {
        if (verdict.hostname !== options.expectedHostname) {
          return { outcome: "rejected", codes: ["hostname-mismatch"] };
        }
        if (verdict.action !== TURNSTILE_ACTION) {
          return { outcome: "rejected", codes: ["action-mismatch"] };
        }
      }
      return { outcome: "valid" };
    },
  };
}
