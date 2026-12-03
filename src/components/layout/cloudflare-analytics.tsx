/** Cloudflare Web Analytics beacon, allowed by the CSP (`security-headers.ts`). */
export const ANALYTICS_BEACON_SRC =
  "https://static.cloudflareinsights.com/beacon.min.js";

// Cloudflare does not document the token format (the dashboard shows 32
// hexadecimal characters); accept a safe set so a format change does not turn
// analytics off, and reject anything that is clearly not a token.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

/**
 * The beacon token (`NEXT_PUBLIC_CF_BEACON_TOKEN`, inlined at build time and
 * set only in production, MASTERPLAN 10.6). An empty or malformed value turns
 * analytics off instead of shipping a broken snippet.
 */
export function getBeaconToken(
  value: string | undefined = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN
): string | undefined {
  return value !== undefined && TOKEN_PATTERN.test(value) ? value : undefined;
}

export type CloudflareAnalyticsProps = Readonly<{
  token: string | undefined;
}>;

/**
 * Cloudflare's manual snippet (Web Analytics, "Sites not proxied through
 * Cloudflare"), placed at the end of `<body>`. Automatic injection stays off at
 * the edge so the snippet is not added twice. Soft navigations are tracked by
 * the beacon itself (SPA support is on by default). Cookieless; no client
 * JavaScript of ours runs for it.
 */
export function CloudflareAnalytics({
  token,
}: CloudflareAnalyticsProps): React.JSX.Element | null {
  if (token === undefined) {
    return null;
  }
  return (
    // Module scripts are deferred already; `defer` states it for the reader
    // and for @next/next/no-sync-scripts.
    <script
      type="module"
      defer
      src={ANALYTICS_BEACON_SRC}
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
