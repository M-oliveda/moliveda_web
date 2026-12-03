// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { handleCspReport, parseCspReport, stripUrl } from "@/lib/csp-report";
import { FixedWindowRateLimiter } from "@/lib/rate-limit";
import { captureLogs } from "@/test/capture-logs";

const LEGACY = {
  "csp-report": {
    "document-uri": "https://moliveda.dev/en?ref=mail#top",
    "violated-directive": "script-src-elem",
    "blocked-uri": "https://evil.test/x.js?token=secret",
    disposition: "report",
    "source-file": "https://moliveda.dev/_next/static/a.js",
    "line-number": 3,
  },
};

const REPORTING = [
  {
    type: "csp-violation",
    body: {
      documentURL: "https://moliveda.dev/fr",
      effectiveDirective: "frame-src",
      blockedURL: "inline",
      disposition: "enforce",
    },
  },
  { type: "deprecation", body: {} },
];

function harness(max = 5): {
  deps: Parameters<typeof handleCspReport>[1];
  lines: Record<string, unknown>[];
} {
  const { logger, lines } = captureLogs();
  return {
    deps: {
      appEnv: "production",
      rateLimiter: new FixedWindowRateLimiter({ max, windowMs: 60_000 }),
      logger,
    },
    lines,
  };
}

function post(body: unknown, type = "application/csp-report"): Request {
  return new Request("https://moliveda.dev/api/v1/csp-report", {
    method: "POST",
    headers: { "content-type": type, "cf-connecting-ip": "203.0.113.7" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("stripUrl", () => {
  it("keeps the origin and path only", () => {
    expect(stripUrl("https://a.test/p?q=1#f")).toBe("https://a.test/p");
    expect(stripUrl("inline")).toBe("inline");
    expect(stripUrl(undefined)).toBeUndefined();
  });
});

describe("parseCspReport", () => {
  it("reads both report formats", () => {
    expect(parseCspReport(LEGACY)).toEqual([
      {
        documentUrl: "https://moliveda.dev/en",
        directive: "script-src-elem",
        blockedUrl: "https://evil.test/x.js",
        disposition: "report",
        sourceFile: "https://moliveda.dev/_next/static/a.js",
        lineNumber: 3,
      },
    ]);
    expect(parseCspReport(REPORTING)).toEqual([
      {
        documentUrl: "https://moliveda.dev/fr",
        directive: "frame-src",
        blockedUrl: "inline",
        disposition: "enforce",
        sourceFile: undefined,
        lineNumber: undefined,
      },
    ]);
    expect(
      parseCspReport({
        "csp-report": { "effective-directive": "img-src" },
      })?.[0]?.directive
    ).toBe("img-src");
    expect(parseCspReport({ hello: "world" })).toBeNull();
  });
});

describe("handleCspReport", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs each violation at warn and answers 204", async () => {
    const { deps, lines } = harness();

    const response = await handleCspReport(post(LEGACY), deps);

    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ severity: "WARNING" });
    expect(JSON.stringify(lines)).not.toContain("secret");
  });

  it("accepts the Reporting API format and caps the lines", async () => {
    const { deps, lines } = harness();
    const many = Array.from({ length: 15 }, () => REPORTING[0]);

    const response = await handleCspReport(
      post(many, "application/reports+json"),
      deps
    );

    expect(response.status).toBe(204);
    expect(lines).toHaveLength(10);
  });

  it.each([
    ["another media type", post(LEGACY, "text/plain"), 415],
    ["malformed JSON", post("{", "application/json"), 400],
    ["an unknown shape", post({ a: 1 }), 400],
    ["a large body", post({ pad: "x".repeat(9000) }), 413],
  ])("refuses %s", async (_label, request, status) => {
    const { deps } = harness();

    expect((await handleCspReport(request, deps)).status).toBe(status);
  });

  it("refuses a request without a content type", async () => {
    const { deps } = harness();
    const request = post(LEGACY);
    request.headers.delete("content-type");

    expect((await handleCspReport(request, deps)).status).toBe(415);
  });

  it("limits each client", async () => {
    const { deps } = harness(1);

    await handleCspReport(post(LEGACY), deps);

    expect((await handleCspReport(post(LEGACY), deps)).status).toBe(429);
  });

  it("rethrows an unexpected body error", async () => {
    const { deps } = harness();
    const broken = new Request("https://moliveda.dev/api/v1/csp-report", {
      method: "POST",
      headers: { "content-type": "application/csp-report" },
      body: new ReadableStream({
        pull() {
          throw new Error("socket closed");
        },
      }),
      duplex: "half",
    } as RequestInit);

    await expect(handleCspReport(broken, deps)).rejects.toThrow(
      "socket closed"
    );
  });
});
