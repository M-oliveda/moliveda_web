// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import {
  createContactDeps,
  expectedTurnstileHostname,
} from "@/features/contact/contact-deps";
import type { ContactResponseBody } from "@/features/contact/contact-response";
import type { FakeEmailSender } from "@/features/contact/email/fake-email-sender";
import { RESEND_EMAILS_URL } from "@/features/contact/email/resend-email-sender";
import {
  CONTACT_BODY_LIMIT_BYTES,
  handleContact,
  isAllowedOrigin,
} from "@/features/contact/service";
import type { IContactDeps } from "@/features/contact/service";
import { SITEVERIFY_URL } from "@/features/contact/turnstile/verify-turnstile";
import { parseEnv } from "@/lib/env";
import { captureLogs } from "@/test/capture-logs";
import { server, setupMswServer } from "@/test/msw";

setupMswServer();

const SITE = "https://moliveda.dev";

const VALID = {
  name: "Ana",
  email: "ana@example.com",
  message: "I would like to talk about a project.",
  locale: "en",
  website: "",
  turnstileToken: "token",
  submissionId: "0b0b5c4e-1f6e-4b8a-9a35-2f9b0c4a1d22",
};

interface IHarness {
  readonly deps: IContactDeps;
  readonly lines: Record<string, unknown>[];
}

function harness(overrides: Record<string, string> = {}): IHarness {
  const { logger, lines } = captureLogs();
  const env = parseEnv({
    APP_ENV: "production",
    ORIGIN_VERIFY_SECRET: "o".repeat(32),
    NEXT_PUBLIC_SITE_URL: SITE,
    TURNSTILE_SECRET_KEY: "turnstile-secret",
    RESEND_API_KEY: "re_key",
    CONTACT_TO_EMAIL: "owner@example.com",
    RATE_LIMIT_MAX_REQUESTS: "2",
    ...overrides,
  });
  return { deps: createContactDeps(env, logger), lines };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${SITE}/api/v1/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: SITE,
      "cf-connecting-ip": "203.0.113.7",
      "x-correlation-id": "corr-1",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function turnstileAnswers(body: Record<string, unknown>, status = 200): void {
  server.use(
    http.post(SITEVERIFY_URL, () => HttpResponse.json(body, { status }))
  );
}

const TURNSTILE_OK = {
  success: true,
  hostname: "moliveda.dev",
  action: "contact",
};

async function read(response: Response): Promise<ContactResponseBody> {
  return (await response.json()) as ContactResponseBody;
}

describe("handleContact", () => {
  it("verifies the token, sends one email and answers the id", async () => {
    const { deps, lines } = harness();
    turnstileAnswers(TURNSTILE_OK);
    let resendBody: Record<string, unknown> = {};
    server.use(
      http.post(RESEND_EMAILS_URL, async ({ request }) => {
        resendBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: "re_1" });
      })
    );

    const response = await handleContact(post(VALID), deps);

    expect(response.status).toBe(200);
    expect(await read(response)).toEqual({ status: "sent", id: "re_1" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-correlation-id")).toBe("corr-1");
    expect(resendBody).toMatchObject({
      to: ["owner@example.com"],
      reply_to: "ana@example.com",
    });
    const sent = lines.find((line) => line.contactOutcome === "sent");
    expect(sent).toMatchObject({
      correlationId: "corr-1",
      providerMessageId: "re_1",
      messageLength: VALID.message.length,
    });
    // Never the visitor's values.
    expect(JSON.stringify(lines)).not.toContain("ana@example.com");
    expect(JSON.stringify(lines)).not.toContain(VALID.message);
  });

  it.each([
    ["no content type", { "content-type": "" }, 415, "unsupported_media_type"],
    [
      "a form post",
      { "content-type": "text/plain" },
      415,
      "unsupported_media_type",
    ],
    [
      "another origin",
      { origin: "https://evil.test" },
      403,
      "forbidden_origin",
    ],
    ["no origin", { origin: "" }, 403, "forbidden_origin"],
    ["a malformed origin", { origin: "not a url" }, 403, "forbidden_origin"],
  ])(
    "refuses %s",
    async (_label, headers: Record<string, string>, status, code) => {
      const { deps } = harness();
      const request = post(VALID, headers);
      if (headers.origin === "") {
        request.headers.delete("origin");
      }

      const response = await handleContact(request, deps);

      expect(response.status).toBe(status);
      expect(await read(response)).toEqual({ status: "error", code });
    }
  );

  it("refuses a request without a content type", async () => {
    const { deps } = harness();
    const request = post(VALID);
    request.headers.delete("content-type");

    expect((await handleContact(request, deps)).status).toBe(415);
  });

  it("accepts a JSON content type with a charset", async () => {
    const { deps } = harness({ EMAIL_DRIVER: "fake" });
    turnstileAnswers(TURNSTILE_OK);

    const response = await handleContact(
      post(VALID, { "content-type": "application/json; charset=utf-8" }),
      deps
    );

    expect(response.status).toBe(200);
  });

  it("refuses a body over 16 KiB with 413", async () => {
    const { deps } = harness();
    const big = { ...VALID, message: "x".repeat(CONTACT_BODY_LIMIT_BYTES) };

    const response = await handleContact(post(big), deps);

    expect(response.status).toBe(413);
  });

  it("rethrows an unexpected body error", async () => {
    const { deps } = harness();
    const request = post(VALID);
    const broken = new Request(request, {
      body: new ReadableStream({
        pull() {
          throw new Error("socket closed");
        },
      }),
      duplex: "half",
    } as RequestInit);

    await expect(handleContact(broken, deps)).rejects.toThrow("socket closed");
  });

  it("limits each address and says when to retry", async () => {
    const { deps } = harness();
    turnstileAnswers({ success: false });

    await handleContact(post(VALID), deps);
    await handleContact(post(VALID), deps);
    const limited = await handleContact(post(VALID), deps);
    const other = await handleContact(
      post(VALID, { "cf-connecting-ip": "198.51.100.1" }),
      deps
    );

    expect(limited.status).toBe(429);
    const body = await read(limited);
    expect(body).toMatchObject({ status: "error", code: "rate_limited" });
    expect(limited.headers.get("retry-after")).toBe("600");
    expect(other.status).toBe(403);
  });

  it("answers 400 for a body that is not JSON", async () => {
    const { deps } = harness();

    const response = await handleContact(post("{not json"), deps);

    expect(response.status).toBe(400);
    expect(await read(response)).toEqual({
      status: "error",
      code: "invalid_json",
    });
  });

  it("lists the visitor's invalid fields only", async () => {
    const { deps } = harness();

    const response = await handleContact(
      post({
        ...VALID,
        name: "Line\nbreak",
        email: "ana@",
        message: "short",
        submissionId: "not-a-uuid",
      }),
      deps
    );

    expect(response.status).toBe(400);
    expect(await read(response)).toEqual({
      status: "invalid",
      fields: ["name", "email", "message"],
    });
  });

  it("answers a filled honeypot like a success and sends nothing", async () => {
    const { deps, lines } = harness();

    const response = await handleContact(
      post({ ...VALID, website: "https://spam.test" }),
      deps
    );

    expect(response.status).toBe(200);
    expect(await read(response)).toMatchObject({ status: "sent" });
    expect(lines.some((line) => line.contactOutcome === "honeypot")).toBe(true);
  });

  it("refuses a rejected token with 403", async () => {
    const { deps } = harness();
    turnstileAnswers({
      success: false,
      "error-codes": ["invalid-input-response"],
    });

    const response = await handleContact(post(VALID), deps);

    expect(response.status).toBe(403);
    expect(await read(response)).toEqual({
      status: "error",
      code: "turnstile_failed",
    });
  });

  it("fails closed with 503 when Turnstile is unreachable", async () => {
    const { deps } = harness();
    server.use(http.post(SITEVERIFY_URL, () => HttpResponse.error()));

    const response = await handleContact(post(VALID), deps);

    expect(response.status).toBe(503);
  });

  it("answers 502 and logs the provider error when Resend fails", async () => {
    const { deps, lines } = harness();
    turnstileAnswers(TURNSTILE_OK);
    server.use(
      http.post(RESEND_EMAILS_URL, () =>
        HttpResponse.json(
          {
            name: "validation_error",
            message: "Invalid `to` field: owner@example.com",
          },
          { status: 422 }
        )
      )
    );

    const response = await handleContact(post(VALID), deps);

    expect(response.status).toBe(502);
    expect(await read(response)).toEqual({
      status: "error",
      code: "send_failed",
    });
    expect(
      lines.find((line) => line.contactOutcome === "send_failed")
    ).toMatchObject({
      providerStatus: 422,
      providerCode: "validation_error",
      providerMessage: "Invalid `to` field: <email>",
    });
  });

  it("logs a sender failure that is not a provider error", async () => {
    const { deps, lines } = harness();
    turnstileAnswers(TURNSTILE_OK);
    const failing: IContactDeps = {
      ...deps,
      emailSender: {
        send: () => Promise.reject(new Error("unexpected")),
      },
    };

    const response = await handleContact(post(VALID), failing);

    expect(response.status).toBe(502);
    const line = lines.find((entry) => entry.contactOutcome === "send_failed");
    expect(line).not.toHaveProperty("providerStatus");
  });

  it("sends locally with the fake driver and test keys", async () => {
    const { logger } = captureLogs();
    const deps = createContactDeps(parseEnv({ APP_ENV: "local" }), logger);
    turnstileAnswers({ success: true, hostname: "example.com" });

    const response = await handleContact(
      post(VALID, {
        origin: "http://localhost:3100",
        "cf-connecting-ip": "",
      }),
      deps
    );

    expect(response.status).toBe(200);
    expect((deps.emailSender as FakeEmailSender).sent).toHaveLength(1);
    expect((deps.emailSender as FakeEmailSender).sent[0]?.message.to).toBe(
      "contact@moliveda.dev"
    );
  });
});

describe("createContactDeps", () => {
  it("passes a custom fetch to the adapters", async () => {
    const { logger } = captureLogs();
    const fetchImpl = vi.fn(() =>
      Promise.resolve(Response.json({ success: false }))
    );
    const deps = createContactDeps(
      parseEnv({ APP_ENV: "local" }),
      logger,
      fetchImpl
    );

    await deps.turnstile.verify({
      token: "t",
      remoteIp: undefined,
      idempotencyKey: "k",
    });

    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(deps.generateId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("isAllowedOrigin", () => {
  it("accepts the site, and loopback only locally", () => {
    const production = { APP_ENV: "production", SITE_URL: SITE } as const;
    const local = { APP_ENV: "local", SITE_URL: undefined } as const;

    expect(isAllowedOrigin(SITE, production)).toBe(true);
    expect(isAllowedOrigin("http://localhost:3000", production)).toBe(false);
    expect(isAllowedOrigin("http://127.0.0.1:8080", local)).toBe(true);
    expect(isAllowedOrigin(SITE, local)).toBe(false);
    expect(
      isAllowedOrigin(SITE, { APP_ENV: "staging", SITE_URL: undefined })
    ).toBe(false);
  });
});

describe("expectedTurnstileHostname", () => {
  it("checks the site's hostname outside local runs", () => {
    expect(
      expectedTurnstileHostname({ APP_ENV: "staging", SITE_URL: SITE })
    ).toBe("moliveda.dev");
    expect(
      expectedTurnstileHostname({ APP_ENV: "local", SITE_URL: SITE })
    ).toBeUndefined();
    expect(
      expectedTurnstileHostname({ APP_ENV: "staging", SITE_URL: undefined })
    ).toBeUndefined();
  });
});
