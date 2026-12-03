import "server-only";

import { createEmailSender } from "@/features/contact/email/create-email-sender";
import type { IContactDeps } from "@/features/contact/service";
import { createTurnstileVerifier } from "@/features/contact/turnstile/verify-turnstile";
import { getEnv } from "@/lib/env";
import type { IEnv } from "@/lib/env";
import { getLogger } from "@/lib/logger";
import { FixedWindowRateLimiter } from "@/lib/rate-limit";

/**
 * Hostname a Turnstile token must come from. Local runs use Cloudflare's test
 * keys, which do not return the site's hostname or action, so they skip it.
 */
export function expectedTurnstileHostname(
  env: Pick<IEnv, "APP_ENV" | "SITE_URL">
): string | undefined {
  if (env.APP_ENV === "local" || env.SITE_URL === undefined) {
    return undefined;
  }
  return new URL(env.SITE_URL).hostname;
}

/** Builds the dependencies of the contact service from the environment. */
export function createContactDeps(
  env: IEnv,
  logger: IContactDeps["logger"],
  fetchImpl?: typeof fetch
): IContactDeps {
  return {
    env,
    emailSender: createEmailSender(env, fetchImpl),
    turnstile: createTurnstileVerifier({
      secret: env.TURNSTILE_SECRET_KEY,
      expectedHostname: expectedTurnstileHostname(env),
      ...(fetchImpl === undefined ? {} : { fetch: fetchImpl }),
    }),
    rateLimiter: new FixedWindowRateLimiter({
      max: env.RATE_LIMIT_MAX_REQUESTS,
      windowMs: env.RATE_LIMIT_WINDOW_SECONDS * 1000,
    }),
    logger,
    generateId: () => crypto.randomUUID(),
  };
}

let cached: IContactDeps | undefined;

/**
 * One set per process (Module pattern): the rate limiter's windows and the
 * fake sender's inbox live as long as the instance.
 */
export function getContactDeps(): IContactDeps {
  cached ??= createContactDeps(getEnv(), getLogger());
  return cached;
}
