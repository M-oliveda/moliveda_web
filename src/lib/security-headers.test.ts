import { describe, expect, it } from "vitest";

import {
  buildContentSecurityPolicy,
  CSP_REPORT_PATH,
  securityHeaderRules,
  securityHeaders,
} from "@/lib/security-headers";

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split("; ").map((directive) => {
      const [name = "", ...values] = directive.split(" ");
      return [name, values];
    })
  );
}

function header(
  headers: readonly { key: string; value: string }[],
  key: string
): string | undefined {
  return headers.find((entry) => entry.key === key)?.value;
}

describe("buildContentSecurityPolicy", () => {
  it("allows only the site, Turnstile and Cloudflare analytics", () => {
    const csp = directives(
      buildContentSecurityPolicy({ appEnv: "production", dev: false })
    );

    expect(csp.get("default-src")).toEqual(["'self'"]);
    expect(csp.get("script-src")).toEqual([
      "'self'",
      "'unsafe-inline'",
      "https://challenges.cloudflare.com",
      "https://static.cloudflareinsights.com",
    ]);
    expect(csp.get("frame-src")).toEqual([
      "'self'",
      "https://challenges.cloudflare.com",
    ]);
    expect(csp.get("connect-src")).toEqual([
      "'self'",
      "https://cloudflareinsights.com",
    ]);
    expect(csp.get("object-src")).toEqual(["'self'"]);
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.get("report-uri")).toEqual([CSP_REPORT_PATH]);
    expect(csp.has("upgrade-insecure-requests")).toBe(true);
  });

  it("adds 'unsafe-eval' only under next dev and upgrades only production", () => {
    const dev = directives(
      buildContentSecurityPolicy({ appEnv: "local", dev: true })
    );

    expect(dev.get("script-src")).toContain("'unsafe-eval'");
    expect(dev.has("upgrade-insecure-requests")).toBe(false);
  });
});

describe("securityHeaders", () => {
  it("enforces the policy in production and keeps it indexable", () => {
    const headers = securityHeaders({ appEnv: "production", dev: false });

    expect(header(headers, "Content-Security-Policy")).toBeDefined();
    expect(header(headers, "Content-Security-Policy-Report-Only")).toBe(
      undefined
    );
    expect(header(headers, "X-Robots-Tag")).toBeUndefined();
    expect(header(headers, "X-Frame-Options")).toBe("DENY");
    expect(header(headers, "Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(header(headers, "Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload"
    );
    expect(header(headers, "Reporting-Endpoints")).toBe(
      'csp-endpoint="/api/v1/csp-report"'
    );
  });

  it.each(["development", "preview", "staging"])(
    "reports only and asks not to be indexed on %s",
    (appEnv) => {
      const headers = securityHeaders({ appEnv, dev: false });

      expect(header(headers, "Content-Security-Policy")).toBeUndefined();
      expect(
        header(headers, "Content-Security-Policy-Report-Only")
      ).toBeDefined();
      expect(header(headers, "X-Robots-Tag")).toBe("noindex, nofollow");
    }
  );

  it("reports only locally, indexable like production", () => {
    const headers = securityHeaders({ appEnv: "local", dev: false });

    expect(
      header(headers, "Content-Security-Policy-Report-Only")
    ).toBeDefined();
    expect(header(headers, "X-Robots-Tag")).toBeUndefined();
  });
});

describe("securityHeaderRules", () => {
  it.each([
    ["production", "Content-Security-Policy"],
    ["staging", "Content-Security-Policy-Report-Only"],
  ])("lets the site frame its own resume PDF (%s)", (appEnv, key) => {
    const [all, resume] = securityHeaderRules({ appEnv, dev: false });

    expect(all?.source).toBe("/:path*");
    expect(resume?.source).toBe("/api/v1/resume/:locale");
    expect(header(resume?.headers ?? [], "X-Frame-Options")).toBe("SAMEORIGIN");
    expect(header(resume?.headers ?? [], key)).toBe("frame-ancestors 'self'");
  });
});
