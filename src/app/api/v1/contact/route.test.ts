// @vitest-environment node
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SITEVERIFY_URL } from "@/features/contact/turnstile/verify-turnstile";
import { server, setupMswServer } from "@/test/msw";

setupMswServer();

describe("POST /api/v1/contact", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("handles a submission with the environment's dependencies", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("LOG_LEVEL", "error");
    vi.resetModules();
    server.use(
      http.post(SITEVERIFY_URL, () => HttpResponse.json({ success: true }))
    );
    const { POST } = await import("@/app/api/v1/contact/route");
    const { getContactDeps } = await import("@/features/contact/contact-deps");

    const response = await POST(
      new Request("http://localhost:3000/api/v1/contact", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          name: "Ana",
          email: "ana@example.com",
          message: "I would like to talk about a project.",
          locale: "es",
          website: "",
          turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
          submissionId: "0b0b5c4e-1f6e-4b8a-9a35-2f9b0c4a1d22",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(getContactDeps()).toBe(getContactDeps());
  });
});
