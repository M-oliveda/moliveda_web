// @vitest-environment node
import { describe, expect, it } from "vitest";

import { RESEND_USER_AGENT } from "@/features/contact/email/resend-email-sender";

import {
  CHECK_USER_AGENT,
  ContactCheckConfigError,
  DEFAULT_FROM_EMAIL,
  DEFAULT_SITE_URL,
  describeResponse,
  formatResult,
  readConfig,
  redact,
  RESEND_API_URL,
  runContactChecks,
} from "./contact-check.ts";

import type { IContactCheckConfig } from "./contact-check.ts";

const SITE = "https://moliveda.dev";
const KEY = "re_FullAccessKey123";

const CONFIG: IContactCheckConfig = {
  siteUrl: SITE,
  fromEmail: DEFAULT_FROM_EMAIL,
  apiKey: undefined,
  toEmail: undefined,
  send: false,
};

interface IRecorded {
  readonly url: string;
  readonly init: RequestInit;
}

type Route = (init: RequestInit) => Response;

const json = (body: unknown, status = 200, headers = {}): Response =>
  Response.json(body, { status, headers });

/** Answers each request from `routes` by method and URL; unknown ones throw. */
function fakeFetch(routes: Readonly<Record<string, Route>>): {
  readonly fetch: typeof fetch;
  readonly requests: IRecorded[];
} {
  const requests: IRecorded[] = [];
  const fetchImpl = (input: string | URL | Request, init: RequestInit = {}) => {
    const url = input instanceof Request ? input.url : input.toString();
    requests.push({ url, init });
    const route = routes[`${init.method ?? "GET"} ${url}`];
    return route === undefined
      ? Promise.reject(new TypeError(`fetch failed: ${url}`))
      : Promise.resolve(route(init));
  };
  return { fetch: fetchImpl, requests };
}

/** Everything healthy, with a full-access key and a verified domain. */
const HEALTHY: Readonly<Record<string, Route>> = {
  [`GET ${SITE}/health`]: () => new Response("ok"),
  [`GET ${SITE}/ready`]: () => new Response("ok"),
  [`POST ${SITE}/api/v1/contact`]: () =>
    json({ status: "error", code: "unsupported_media_type" }, 415),
  [`POST ${RESEND_API_URL}/emails`]: (init) =>
    new Headers(init.headers).get("authorization") === `Bearer ${KEY}`
      ? json({ id: "email-1" })
      : json({ name: "validation_error", message: "API key is invalid" }, 401),
  [`GET ${RESEND_API_URL}/domains`]: () =>
    json({ data: [{ name: "moliveda.dev", status: "verified" }] }),
};

function headerOf(request: IRecorded | undefined, name: string): string | null {
  return new Headers(request?.init.headers).get(name);
}

describe("readConfig", () => {
  it("uses the production defaults", () => {
    expect(readConfig([], {})).toEqual({
      siteUrl: DEFAULT_SITE_URL,
      fromEmail: DEFAULT_FROM_EMAIL,
      apiKey: undefined,
      toEmail: undefined,
      send: false,
    });
  });

  it("reads the environment, trims values and drops a trailing slash", () => {
    expect(
      readConfig(["--send"], {
        SITE_URL: "http://localhost:3000/",
        CONTACT_FROM_EMAIL: " from@example.com ",
        RESEND_API_KEY: KEY,
        CONTACT_TO_EMAIL: "owner@example.com",
      })
    ).toEqual({
      siteUrl: "http://localhost:3000",
      fromEmail: "from@example.com",
      apiKey: KEY,
      toEmail: "owner@example.com",
      send: true,
    });
    expect(readConfig([], { RESEND_API_KEY: "  " }).apiKey).toBeUndefined();
  });

  it("refuses unknown arguments and a site URL with a path", () => {
    expect(() => readConfig(["--sned"], {})).toThrow(ContactCheckConfigError);
    expect(() =>
      readConfig([], { SITE_URL: "https://moliveda.dev/en" })
    ).toThrow("SITE_URL must be an origin, no path");
  });
});

describe("redact", () => {
  it("removes addresses and Resend keys", () => {
    expect(redact(`to owner@example.com with ${KEY}`)).toBe(
      "to <email> with <key>"
    );
  });
});

describe("describeResponse", () => {
  it("shows the edge headers and Resend's error", () => {
    const response = json(
      {
        message:
          "This API key is not authorized to send emails from moliveda.dev",
      },
      403,
      { server: "cloudflare", "cf-ray": "abc-GRU" }
    );
    expect(
      describeResponse({
        response,
        text: "",
        json: {
          name: "validation_error",
          message: "Not allowed for owner@example.com",
        },
      })
    ).toBe(
      'status=403 content-type=application/json server=cloudflare cf-ray=abc-GRU name=validation_error message="Not allowed for <email>"'
    );
  });

  it("shows a challenge and the start of a non-JSON body", () => {
    const response = new Response(null, {
      status: 403,
      headers: { "cf-mitigated": "challenge" },
    });
    expect(
      describeResponse({
        response,
        text: `error code: 1010\n${"x".repeat(300)}`,
        json: null,
      })
    ).toBe(
      `status=403 content-type=- server=- cf-ray=- cf-mitigated=challenge edge-code=1010 body="error code: 1010 ${"x".repeat(143)}"`
    );
    expect(
      describeResponse({ response, text: "<html>", json: null })
    ).not.toContain("edge-code");
  });
});

describe("runContactChecks", () => {
  it("passes read-only checks and skips the key checks without a key", async () => {
    const { fetch, requests } = fakeFetch(HEALTHY);

    const results = await runContactChecks(CONFIG, fetch);

    expect(results.map(({ name, status }) => `${status} ${name}`)).toEqual([
      "pass site /health",
      "pass site /ready",
      "pass contact route refuses text/plain",
      "pass resend API reachable",
      "info resend sending domain",
      "info resend test email",
    ]);
    const contact = requests.find((r) => r.url.endsWith("/api/v1/contact"));
    expect(headerOf(contact, "content-type")).toBe("text/plain");
    const probe = requests.find((r) => r.url === `${RESEND_API_URL}/emails`);
    expect(headerOf(probe, "user-agent")).toBe(RESEND_USER_AGENT);
    expect(requests.every((r) => r.init.redirect === "manual")).toBe(true);
  });

  it("checks the domain and sends one email like the app", async () => {
    const { fetch, requests } = fakeFetch(HEALTHY);

    const results = await runContactChecks(
      { ...CONFIG, apiKey: KEY, toEmail: "owner@example.com", send: true },
      fetch
    );

    expect(results.slice(-2)).toEqual([
      {
        name: "resend sending domain",
        status: "pass",
        detail: "moliveda.dev verified",
      },
      { name: "resend test email", status: "pass", detail: "id=email-1" },
    ]);
    const sent = requests.filter(
      (r) => r.url === `${RESEND_API_URL}/emails`
    )[1];
    expect(headerOf(sent, "user-agent")).toBe(CHECK_USER_AGENT);
    expect(headerOf(sent, "idempotency-key")).toMatch(/^[0-9a-f-]{36}$/);
    expect(JSON.parse(sent?.init.body as string)).toMatchObject({
      from: DEFAULT_FROM_EMAIL,
      to: ["owner@example.com"],
    });
    expect(results.map(formatResult).join("\n")).not.toContain(KEY);
  });

  it("reports the refusal of a key limited to another domain", async () => {
    const { fetch } = fakeFetch({
      ...HEALTHY,
      [`GET ${RESEND_API_URL}/domains`]: () =>
        json({ name: "restricted_api_key", message: "send only" }, 401),
      [`POST ${RESEND_API_URL}/emails`]: (init) =>
        new Headers(init.headers).get("authorization") === `Bearer ${KEY}`
          ? json(
              {
                statusCode: 403,
                message:
                  "This API key is not authorized to send emails from moliveda.dev",
              },
              403
            )
          : json({ name: "validation_error" }, 401),
    });

    const results = await runContactChecks(
      { ...CONFIG, apiKey: KEY, toEmail: "owner@example.com", send: true },
      fetch
    );

    expect(results.at(-2)?.status).toBe("info");
    expect(results.at(-1)).toMatchObject({ status: "fail" });
    expect(results.at(-1)?.detail).toContain(
      'message="This API key is not authorized to send emails from moliveda.dev"'
    );
  });

  it("fails each broken step with what answered", async () => {
    const { fetch } = fakeFetch({
      [`GET ${SITE}/health`]: () => new Response("down", { status: 503 }),
      [`POST ${SITE}/api/v1/contact`]: () => json({ status: "sent" }, 200),
      [`POST ${RESEND_API_URL}/emails`]: () =>
        new Response("<html>blocked</html>", { status: 403 }),
      [`GET ${RESEND_API_URL}/domains`]: () => json({ data: "nope" }),
    });

    const results = await runContactChecks(
      { ...CONFIG, apiKey: KEY, send: true },
      fetch
    );

    expect(results.map(({ name, status }) => `${status} ${name}`)).toEqual([
      "fail site /health",
      "fail site /ready",
      "fail contact route refuses text/plain",
      "fail resend API reachable",
      "fail resend sending domain",
      "fail resend test email",
    ]);
    expect(results[1]?.detail).toBe(
      "TypeError: fetch failed: https://moliveda.dev/ready"
    );
    expect(results[3]?.detail).toContain('body="<html>blocked</html>"');
    expect(results[5]?.detail).toBe(
      "--send needs RESEND_API_KEY and CONTACT_TO_EMAIL"
    );
  });

  it("fails a check that throws, and reports domain problems", async () => {
    const { fetch } = fakeFetch({
      ...HEALTHY,
      [`POST ${SITE}/api/v1/contact`]: () => {
        throw new Error("boom");
      },
      [`GET ${RESEND_API_URL}/domains`]: () =>
        json({
          data: [{ name: "syncboard.moliveda.dev", status: "verified" }, {}],
        }),
    });
    const withKey = { ...CONFIG, apiKey: KEY };

    const results = await runContactChecks(withKey, fetch);

    expect(results[2]).toEqual({
      name: "contact route refuses text/plain",
      status: "fail",
      detail: "Error: boom",
    });
    expect(results[4]?.detail).toBe("moliveda.dev is not in the account");

    const pending = fakeFetch({
      ...HEALTHY,
      [`GET ${RESEND_API_URL}/domains`]: () =>
        json({ data: [{ name: "moliveda.dev", status: "pending" }] }),
    });
    const second = await runContactChecks(withKey, pending.fetch);
    expect(second[4]?.detail).toBe("moliveda.dev is pending");

    const broken = fakeFetch({
      ...HEALTHY,
      [`GET ${RESEND_API_URL}/domains`]: () => new Response("[]"),
    });
    const third = await runContactChecks(
      { ...withKey, fromEmail: "no-domain" },
      broken.fetch
    );
    expect(third[4]?.status).toBe("fail");
  });
});

describe("formatResult", () => {
  it("prints the status, name and detail", () => {
    expect(
      formatResult({ name: "site /health", status: "pass", detail: "200" })
    ).toBe("PASS  site /health: 200");
  });
});
