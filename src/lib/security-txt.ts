/**
 * `/.well-known/security.txt` (RFC 9116, MASTERPLAN 4.8). Reports go through
 * GitHub's private vulnerability reporting (owner decision), as in
 * SECURITY.md.
 */
export const SECURITY_CONTACT =
  "https://github.com/M-oliveda/moliveda_web/security/advisories/new";

export const SECURITY_POLICY =
  "https://github.com/M-oliveda/moliveda_web/blob/main/SECURITY.md";

/** RFC 9116 recommends an expiry under a year; it is recomputed per request. */
export const SECURITY_TXT_VALIDITY_DAYS = 180;

export function buildSecurityTxt(now: Date, siteUrl: string): string {
  const expires = new Date(
    now.getTime() + SECURITY_TXT_VALIDITY_DAYS * 24 * 60 * 60 * 1000
  );
  return [
    `Contact: ${SECURITY_CONTACT}`,
    `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, "Z")}`,
    `Policy: ${SECURITY_POLICY}`,
    "Preferred-Languages: en, es, pt",
    `Canonical: ${new URL("/.well-known/security.txt", siteUrl).href}`,
    "",
  ].join("\n");
}

/** The response, plain text and cacheable for a day. */
export function createSecurityTxtResponse(
  now: Date,
  siteUrl: string
): Response {
  return new Response(buildSecurityTxt(now, siteUrl), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
