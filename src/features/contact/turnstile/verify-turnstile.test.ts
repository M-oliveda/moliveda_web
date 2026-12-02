// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  createTurnstileVerifier,
  SITEVERIFY_URL,
} from "@/features/contact/turnstile/verify-turnstile";
import { server, setupMswServer } from "@/test/msw";

setupMswServer();

const CHECK = {
  token: "token",
  remoteIp: "203.0.113.7",
  idempotencyKey: "0b0b5c4e-1f6e-4b8a-9a35-2f9b0c4a1d22",
};

function answer(body: Record<string, unknown>, status = 200): void {
  server.use(
    http.post(SITEVERIFY_URL, () => HttpResponse.json(body, { status }))
  );
}

const strict = createTurnstileVerifier({
  secret: "secret",
  expectedHostname: "moliveda.dev",
});

describe("Turnstile verifier", () => {
  it("sends the secret, token, address and idempotency key", async () => {
    let sent: unknown;
    server.use(
      http.post(SITEVERIFY_URL, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          success: true,
          hostname: "moliveda.dev",
          action: "contact",
        });
      })
    );

    await expect(strict.verify(CHECK)).resolves.toEqual({ outcome: "valid" });
    expect(sent).toEqual({
      secret: "secret",
      response: "token",
      remoteip: "203.0.113.7",
      idempotency_key: CHECK.idempotencyKey,
    });
  });

  it("omits an unknown address and skips the checks for test keys", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(SITEVERIFY_URL, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ success: true, hostname: "example.com" });
      })
    );
    const local = createTurnstileVerifier({
      secret: "secret",
      expectedHostname: undefined,
    });

    await expect(
      local.verify({ ...CHECK, remoteIp: undefined })
    ).resolves.toEqual({ outcome: "valid" });
    expect(sent).not.toHaveProperty("remoteip");
  });

  it.each([
    [
      { success: false, "error-codes": ["timeout-or-duplicate"] },
      ["timeout-or-duplicate"],
    ],
    [{ success: false }, []],
    [
      { success: true, hostname: "evil.test", action: "contact" },
      ["hostname-mismatch"],
    ],
    [
      { success: true, hostname: "moliveda.dev", action: "login" },
      ["action-mismatch"],
    ],
  ])("rejects %j", async (body, codes) => {
    answer(body);

    await expect(strict.verify(CHECK)).resolves.toEqual({
      outcome: "rejected",
      codes,
    });
  });

  it("is unavailable on a server error, a malformed answer or a network error", async () => {
    answer({}, 500);
    await expect(strict.verify(CHECK)).resolves.toEqual({
      outcome: "unavailable",
    });

    answer({ unexpected: true });
    await expect(strict.verify(CHECK)).resolves.toEqual({
      outcome: "unavailable",
    });

    server.use(http.post(SITEVERIFY_URL, () => HttpResponse.error()));
    await expect(strict.verify(CHECK)).resolves.toEqual({
      outcome: "unavailable",
    });
  });

  it("is unavailable after its timeout (fail closed)", async () => {
    server.use(
      http.post(SITEVERIFY_URL, async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json({ success: true });
      })
    );
    const slow = createTurnstileVerifier({
      secret: "secret",
      expectedHostname: undefined,
      timeoutMs: 20,
      fetch,
    });

    await expect(slow.verify(CHECK)).resolves.toEqual({
      outcome: "unavailable",
    });
  });
});
