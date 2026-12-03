import "server-only";

import type { ICspReportDeps } from "@/lib/csp-report";
import { getEnv } from "@/lib/env";
import { getLogger } from "@/lib/logger";
import { FixedWindowRateLimiter } from "@/lib/rate-limit";

/** Reports per client per minute; a page load sends a few at most. */
export const CSP_REPORTS_PER_MINUTE = 30;

let cached: ICspReportDeps | undefined;

/** One set per process, so the rate limit spans requests. */
export function getCspReportDeps(): ICspReportDeps {
  cached ??= {
    appEnv: getEnv().APP_ENV,
    rateLimiter: new FixedWindowRateLimiter({
      max: CSP_REPORTS_PER_MINUTE,
      windowMs: 60_000,
    }),
    logger: getLogger(),
  };
  return cached;
}
