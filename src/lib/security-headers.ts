/**
 * Security headers (MASTERPLAN 4.8), built by pure functions and sent from
 * `next.config.ts`. `APP_ENV` is a build argument (Dockerfile `builder`), so
 * each environment's image carries its own policy.
 *
 * Nonces are not used (owner decision, Phase 6): they would force every page
 * to render per request, which disables static pages, Partial Prerendering
 * and Cloudflare's cache (Next.js "Content Security Policy" guide). Inline
 * scripts (Next.js' RSC payload, `next-themes`) are allowed with
 * `'unsafe-inline'`, a documented gap; every other directive stays strict.
 */

export interface IHeader {
  readonly key: string;
  readonly value: string;
}

export interface IHeaderRule {
  readonly source: string;
  readonly headers: IHeader[];
}

export interface ISecurityHeaderOptions {
  /** `APP_ENV` of the build. */
  readonly appEnv: string;
  /** `next dev`: React needs `'unsafe-eval'` for its debugging features. */
  readonly dev: boolean;
}

/**
 * Deployed environments that are not production: search engines must not
 * index them (MASTERPLAN 4.8). Local runs are never public, so they behave
 * like production, which lets Lighthouse audit the real SEO setup.
 */
export const HIDDEN_ENVIRONMENTS: ReadonlySet<string> = new Set([
  "development",
  "preview",
  "staging",
]);

/** Where browsers send CSP violation reports. */
export const CSP_REPORT_PATH = "/api/v1/csp-report";

/** Name of the reporting endpoint in `Reporting-Endpoints`. */
export const CSP_REPORT_GROUP = "csp-endpoint";

const TURNSTILE = "https://challenges.cloudflare.com";
const ANALYTICS_SCRIPT = "https://static.cloudflareinsights.com";
const ANALYTICS_BEACON = "https://cloudflareinsights.com";

/** The policy as one header value; directives in a stable order. */
export function buildContentSecurityPolicy(
  options: ISecurityHeaderOptions
): string {
  const production = options.appEnv === "production";
  const directives: [string, ...string[]][] = [
    ["default-src", "'self'"],
    [
      "script-src",
      "'self'",
      "'unsafe-inline'",
      ...(options.dev ? ["'unsafe-eval'"] : []),
      TURNSTILE,
      ANALYTICS_SCRIPT,
    ],
    ["style-src", "'self'", "'unsafe-inline'"],
    ["img-src", "'self'", "data:", "blob:"],
    ["font-src", "'self'"],
    ["connect-src", "'self'", ANALYTICS_BEACON],
    // The resume PDF (`<object>`) and the Turnstile widget.
    ["frame-src", "'self'", TURNSTILE],
    ["object-src", "'self'"],
    ["worker-src", "'self'", "blob:"],
    ["manifest-src", "'self'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
    ["report-uri", CSP_REPORT_PATH],
    ["report-to", CSP_REPORT_GROUP],
    // The `.dev` domain is HSTS-preloaded; the other environments may be
    // reached over plain HTTP locally.
    ...(production ? [["upgrade-insecure-requests"] as [string]] : []),
  ];
  return directives.map((parts) => parts.join(" ")).join("; ");
}

/**
 * Headers for every response. Production enforces the policy; the other
 * environments send it as report-only first (MASTERPLAN 4.8). Deployed
 * non-production environments also ask search engines not to index them.
 */
export function securityHeaders(options: ISecurityHeaderOptions): IHeader[] {
  const production = options.appEnv === "production";
  const headers: IHeader[] = [
    {
      key: production
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
      value: buildContentSecurityPolicy(options),
    },
    {
      key: "Reporting-Endpoints",
      value: `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"`,
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-Frame-Options", value: "DENY" },
  ];
  if (HIDDEN_ENVIRONMENTS.has(options.appEnv)) {
    headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  }
  return headers;
}

/**
 * `next.config.ts` `headers()` rules. The resume PDF is embedded by the site's
 * own dialog, so it may be framed by the same origin; a later rule overrides
 * the same key (Next.js `headers` docs).
 */
export function securityHeaderRules(
  options: ISecurityHeaderOptions
): IHeaderRule[] {
  return [
    { source: "/:path*", headers: securityHeaders(options) },
    {
      source: "/api/v1/resume/:locale",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        {
          key:
            options.appEnv === "production"
              ? "Content-Security-Policy"
              : "Content-Security-Policy-Report-Only",
          value: "frame-ancestors 'self'",
        },
      ],
    },
  ];
}
