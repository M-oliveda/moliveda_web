// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

describe("POST /api/v1/csp-report", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("handles a report with the environment's dependencies", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("LOG_LEVEL", "error");
    vi.resetModules();
    const { POST } = await import("@/app/api/v1/csp-report/route");
    const { getCspReportDeps } = await import("@/lib/csp-report-deps");

    const response = await POST(
      new Request("http://localhost/api/v1/csp-report", {
        method: "POST",
        headers: { "content-type": "application/csp-report" },
        body: JSON.stringify({ "csp-report": { "blocked-uri": "inline" } }),
      })
    );

    expect(response.status).toBe(204);
    expect(getCspReportDeps()).toBe(getCspReportDeps());
  });
});
