// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import {
  extractImagePaths,
  formatResult,
  IMAGE_PAGE,
  imageChecks,
  parseArguments,
  publicChecks,
  runChecks,
  runPageImageChecks,
  SmokeConfigError,
  smokeChecks,
} from "./smoke.ts";

import type { ISmokeCheck, ISmokeOptions } from "./smoke.ts";

const BASE_URL = "https://moliveda-web-123.us-central1.run.app";
const CREDENTIALS = {
  basicAuthUsername: "reviewer",
  basicAuthPassword: "gate-password",
};
const ORIGIN_SECRET = "o".repeat(48);

type Handler = (url: URL, init: RequestInit) => Response;

/** A fake fetch that answers from `handler` and records each request. */
function fakeFetch(handler: Handler): {
  readonly fetch: typeof fetch;
  readonly requests: { url: string; init: RequestInit }[];
} {
  const requests: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(input instanceof Request ? input.url : input);
    requests.push({ url: url.toString(), init });
    return Promise.resolve(handler(url, init));
  };
  return { fetch: fetchImpl, requests };
}

function options(fetchImpl: typeof fetch, attempts = 3): ISmokeOptions {
  return {
    fetch: fetchImpl,
    attempts,
    delayMs: 5,
    sleep: vi.fn(() => Promise.resolve()),
  };
}

function header(init: RequestInit, name: string): string | undefined {
  return (init.headers as Record<string, string> | undefined)?.[name];
}

/** The app's locale routing: `/` redirects to `/en`, pages are served. */
function localizedApp(url: URL, headers: Record<string, string>): Response {
  if (url.pathname === "/") {
    return new Response(null, {
      status: 307,
      headers: { ...headers, Location: `${BASE_URL}/en` },
    });
  }
  return new Response(null, { status: 200, headers });
}

/** The gate as deployed: probes open, pages behind basic auth, noindex everywhere. */
function gate(url: URL, init: RequestInit): Response {
  const headers = { "X-Robots-Tag": "noindex, nofollow" };
  if (url.pathname === "/health" || url.pathname === "/ready") {
    return new Response("{}", { status: 200, headers });
  }
  if (header(init, "authorization") === undefined) {
    return new Response(null, { status: 401, headers });
  }
  return localizedApp(url, headers);
}

/** The production app behind the origin guard. */
function guardedApp(url: URL, init: RequestInit): Response {
  if (url.pathname === "/health" || url.pathname === "/ready") {
    return new Response("{}", { status: 200 });
  }
  if (header(init, "x-origin-verify") !== ORIGIN_SECRET) {
    return new Response(null, { status: 403 });
  }
  return localizedApp(url, {});
}

describe("smokeChecks", () => {
  it("checks the gate with and without credentials", () => {
    const checks = smokeChecks("gated", CREDENTIALS);

    expect(
      checks.map((check) => [check.path, check.expectStatus])
    ).toStrictEqual([
      ["/health", 200],
      ["/ready", 200],
      ["/", 401],
      ["/", 307],
      ["/en", 200],
    ]);
    expect(
      checks.every((check) => check.expectHeaders?.[0]?.contains === "noindex")
    ).toBe(true);
    const authorization = `Basic ${Buffer.from("reviewer:gate-password").toString("base64")}`;
    expect(checks[3]?.headers).toStrictEqual({
      authorization,
      "accept-language": "en",
    });
    expect(checks[3]?.expectHeaders?.[1]).toStrictEqual({
      name: "location",
      contains: "/en",
    });
    expect(checks[4]?.headers).toStrictEqual({ authorization });
  });

  it("checks the production origin guard", () => {
    const checks = smokeChecks("production", { originSecret: ORIGIN_SECRET });

    expect(
      checks.map((check) => [check.path, check.expectStatus])
    ).toStrictEqual([
      ["/health", 200],
      ["/ready", 200],
      ["/", 403],
      ["/", 307],
      ["/en", 200],
    ]);
    expect(checks[3]?.headers).toStrictEqual({
      "x-origin-verify": ORIGIN_SECRET,
      "accept-language": "en",
    });
    expect(checks[4]?.headers).toStrictEqual({
      "x-origin-verify": ORIGIN_SECRET,
    });
  });

  it.each([
    ["gated", {}],
    ["gated", { basicAuthUsername: "reviewer" }],
    ["production", {}],
  ] as const)("refuses to run %s without its secrets", (mode, secrets) => {
    expect(() => smokeChecks(mode, secrets)).toThrow(SmokeConfigError);
  });
});

describe("runChecks", () => {
  it("passes against a working gate and never follows redirects", async () => {
    const { fetch, requests } = fakeFetch(gate);

    const results = await runChecks(
      BASE_URL,
      smokeChecks("gated", CREDENTIALS),
      options(fetch)
    );

    expect(results.every((result) => result.ok)).toBe(true);
    expect(requests).toHaveLength(5);
    expect(requests.every(({ init }) => init.redirect === "manual")).toBe(true);
    expect(requests[0]?.url).toBe(`${BASE_URL}/health`);
  });

  it("passes against a guarded production candidate", async () => {
    const { fetch } = fakeFetch(guardedApp);

    const results = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }),
      options(fetch)
    );

    expect(results.map((result) => result.ok)).toStrictEqual([
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it("fails an open gate, a missing noindex header and an unguarded production", async () => {
    const open = await runChecks(
      BASE_URL,
      smokeChecks("gated", CREDENTIALS),
      options(fakeFetch(() => new Response(null, { status: 200 })).fetch, 1)
    );

    expect(open.map((result) => result.detail)).toStrictEqual([
      'header x-robots-tag lacks "noindex"',
      'header x-robots-tag lacks "noindex"',
      "status 200, expected 401",
      "status 200, expected 307",
      'header x-robots-tag lacks "noindex"',
    ]);

    const unguarded = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }),
      options(fakeFetch(() => new Response(null, { status: 200 })).fetch, 1)
    );

    expect(unguarded.map((result) => result.ok)).toStrictEqual([
      true,
      true,
      false,
      false,
      true,
    ]);
  });

  it("fails a redirect to the wrong locale", async () => {
    const { fetch } = fakeFetch(
      () =>
        new Response(null, {
          status: 307,
          headers: { Location: `${BASE_URL}/fr` },
        })
    );
    const [redirect] = smokeChecks("production", {
      originSecret: ORIGIN_SECRET,
    }).filter((check) => check.expectStatus === 307);

    const results = await runChecks(
      BASE_URL,
      redirect === undefined ? [] : [redirect],
      options(fetch, 1)
    );

    expect(results.map((result) => result.detail)).toStrictEqual([
      'header location lacks "/en"',
    ]);
  });

  it("retries a failing check until it passes", async () => {
    let calls = 0;
    const { fetch } = fakeFetch(() => {
      calls += 1;
      return new Response(null, { status: calls < 3 ? 503 : 200 });
    });
    const smokeOptions = options(fetch, 5);

    const [result] = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }).slice(0, 1),
      smokeOptions
    );

    expect(result?.ok).toBe(true);
    expect(calls).toBe(3);
    expect(smokeOptions.sleep).toHaveBeenCalledTimes(2);
  });

  it("reports network errors by name after the last attempt", async () => {
    const failing = (() =>
      Promise.reject(new TypeError("fetch failed"))) as typeof fetch;
    const smokeOptions = options(failing, 2);

    const [result] = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }).slice(0, 1),
      smokeOptions
    );

    expect(result).toMatchObject({ ok: false, detail: "TypeError" });
    expect(smokeOptions.sleep).toHaveBeenCalledTimes(1);

    const [other] = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }).slice(0, 1),
      options(() => Promise.reject(new Error("x")), 1)
    );
    expect(other?.detail).toBe("Error");

    const [thrown] = await runChecks(
      BASE_URL,
      smokeChecks("production", { originSecret: ORIGIN_SECRET }).slice(0, 1),
      // A fetch that rejects with a non-Error value.
      options(vi.fn<typeof fetch>().mockRejectedValue("boom"), 1)
    );
    expect(thrown?.detail).toBe("request failed");
  });
});

describe("formatResult", () => {
  it("never prints the headers that were sent", async () => {
    const { fetch } = fakeFetch(gate);
    const results = await runChecks(
      BASE_URL,
      smokeChecks("gated", CREDENTIALS),
      options(fetch)
    );
    const lines = results.map(formatResult);

    expect(lines[3]).toBe(
      "ok   GET /: / redirects to a locale with credentials (status 307)"
    );
    expect(lines[4]).toBe(
      "ok   GET /en: /en is served with credentials (status 200)"
    );
    expect(lines.join("\n")).not.toContain("gate-password");
    expect(lines.join("\n")).not.toContain(
      Buffer.from("reviewer:gate-password").toString("base64")
    );
  });

  it("marks failures", () => {
    const [check] = smokeChecks("production", { originSecret: ORIGIN_SECRET });

    expect(
      formatResult({
        check: check!,
        ok: false,
        detail: "status 500, expected 200",
      })
    ).toBe("FAIL GET /health: /health answers (status 500, expected 200)");
  });
});

describe("parseArguments", () => {
  it("accepts a mode and a run.app URL", () => {
    expect(parseArguments(["gated", BASE_URL])).toStrictEqual({
      mode: "gated",
      baseUrl: BASE_URL,
    });
  });

  it.each([
    [[]],
    [["staging", BASE_URL]],
    [["gated"]],
    [["gated", "http://moliveda-web-123.us-central1.run.app"]],
    [["production", "https://moliveda.dev"]],
  ])("rejects %j", (args) => {
    expect(() => parseArguments(args)).toThrow(SmokeConfigError);
  });
});

const SITE_URL = "https://moliveda.dev";

const PRODUCTION_HEADERS = {
  "cf-ray": "8f00000000000000-GRU",
  "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
};

/** The public site as Cloudflare serves it: redirects at the edge, app behind it. */
function publicSite(url: URL, init: RequestInit): Response {
  if (url.protocol === "http:") {
    return new Response(null, {
      status: 301,
      headers: { location: `https://${url.host}${url.pathname}` },
    });
  }
  if (url.host === "www.moliveda.dev") {
    return new Response(null, {
      status: 301,
      headers: { location: `${SITE_URL}${url.pathname}${url.search}` },
    });
  }
  if (url.pathname === "/" && header(init, "accept-language") === "en") {
    return new Response(null, {
      status: 307,
      headers: { ...PRODUCTION_HEADERS, location: `${SITE_URL}/en` },
    });
  }
  return new Response(null, { status: 200, headers: PRODUCTION_HEADERS });
}

function only(name: string): ISmokeCheck {
  const check = publicChecks(SITE_URL).find((item) => item.name === name);
  if (check === undefined) {
    throw new Error(`no check named ${name}`);
  }
  return check;
}

describe("publicChecks", () => {
  it("covers the probes, every locale, the files and the redirects", () => {
    expect(
      publicChecks(SITE_URL).map((check) => [check.path, check.expectStatus])
    ).toStrictEqual([
      ["/health", 200],
      ["/ready", 200],
      ["/", 307],
      ["/en", 200],
      ["/es", 200],
      ["/pt", 200],
      ["/fr", 200],
      ["/en", 200],
      ["/sitemap.xml", 200],
      ["/robots.txt", 200],
      ["/.well-known/security.txt", 200],
      ["https://www.moliveda.dev/en?smoke=1", 301],
      ["http://moliveda.dev/en", 301],
    ]);
  });

  it("passes against the site behind Cloudflare, sending no secret", async () => {
    const { fetch, requests } = fakeFetch(publicSite);

    const results = await runChecks(
      SITE_URL,
      publicChecks(SITE_URL),
      options(fetch)
    );

    expect(results.filter((result) => !result.ok)).toStrictEqual([]);
    expect(
      requests.some(
        (request) => header(request.init, "x-origin-verify") !== undefined
      )
    ).toBe(false);
  });

  it("fails when a response did not cross Cloudflare", async () => {
    const { fetch } = fakeFetch(() => new Response(null, { status: 200 }));

    const [result] = await runChecks(
      SITE_URL,
      [only("/fr is served through Cloudflare")],
      options(fetch, 1)
    );

    expect(result?.detail).toBe('header cf-ray lacks ""');
  });

  it.each(["content-security-policy-report-only", "x-robots-tag"])(
    "fails when /en sends %s",
    async (name) => {
      const { fetch } = fakeFetch(
        () =>
          new Response(null, {
            status: 200,
            headers: { ...PRODUCTION_HEADERS, [name]: "x" },
          })
      );

      const [result] = await runChecks(
        SITE_URL,
        [only("/en has the production headers")],
        options(fetch, 1)
      );

      expect(result).toMatchObject({
        ok: false,
        detail: `unexpected header ${name}`,
      });
    }
  );

  it("fails when www drops the query", async () => {
    const { fetch } = fakeFetch(
      () =>
        new Response(null, {
          status: 301,
          headers: { location: `${SITE_URL}/en` },
        })
    );

    const [result] = await runChecks(
      SITE_URL,
      [only("www redirects to the apex, keeping path and query")],
      options(fetch, 1)
    );

    expect(result?.ok).toBe(false);
  });
});

describe("parseArguments for the public site", () => {
  it("accepts the site URL", () => {
    expect(parseArguments(["public", SITE_URL])).toStrictEqual({
      mode: "public",
      baseUrl: SITE_URL,
    });
  });

  it.each([
    "http://moliveda.dev",
    "https://moliveda.dev/en",
    "https://localhost",
    BASE_URL,
  ])("rejects %s", (url) => {
    expect(() => parseArguments(["public", url])).toThrow(SmokeConfigError);
  });
});

describe("extractImagePaths", () => {
  it("collects same-origin src and srcset paths once, in page order", () => {
    const html = [
      '<picture><img alt="Photo" src="/profile/a-64.jpeg"',
      ' srcset="/profile/a-64.jpeg 1x, /profile/a-128.jpeg 2x"></picture>',
      '<IMG SRC="/_next/image?url=%2Fp.jpeg&amp;w=64&amp;q=75">',
      '<img src="https://example.com/x.png"><img src="//cdn.test/y.png">',
      '<img src="data:image/png;base64,AAAA"><img alt="no source">',
    ].join("");

    expect(extractImagePaths(html)).toStrictEqual([
      "/profile/a-64.jpeg",
      "/profile/a-128.jpeg",
      "/_next/image?url=%2Fp.jpeg&w=64&q=75",
    ]);
  });

  it("returns nothing for a page without images", () => {
    expect(extractImagePaths("<main><p>Text</p></main>")).toStrictEqual([]);
  });
});

describe("imageChecks", () => {
  it("expects each image to be served as an image, with the given headers", () => {
    const headers = { "x-origin-verify": ORIGIN_SECRET };

    expect(imageChecks(["/a.jpeg"], headers)).toStrictEqual([
      {
        name: `${IMAGE_PAGE} image is served`,
        path: "/a.jpeg",
        headers,
        expectStatus: 200,
        expectHeaders: [{ name: "content-type", contains: "image/" }],
      },
    ]);
  });
});

describe("runPageImageChecks", () => {
  const PAGE =
    '<img src="/profile/a-64.jpeg" srcset="/profile/a-64.jpeg 1x, /profile/a-128.jpeg 2x">';

  /** The production app: the page and its images behind the origin guard. */
  function imageApp(images: Record<string, Response>) {
    return (url: URL, init: RequestInit): Response => {
      if (header(init, "x-origin-verify") !== ORIGIN_SECRET) {
        return new Response(null, { status: 403 });
      }
      if (url.pathname === IMAGE_PAGE) {
        return new Response(PAGE, { status: 200 });
      }
      return images[url.pathname] ?? new Response(null, { status: 404 });
    };
  }

  const jpeg = (): Response =>
    new Response("x", {
      status: 200,
      headers: { "content-type": "image/jpeg" },
    });
  const headers = { "x-origin-verify": ORIGIN_SECRET };

  it("passes when every image on the page is served as an image", async () => {
    const { fetch: fetchImpl, requests } = fakeFetch(
      imageApp({ "/profile/a-64.jpeg": jpeg(), "/profile/a-128.jpeg": jpeg() })
    );

    const results = await runPageImageChecks(
      BASE_URL,
      headers,
      options(fetchImpl)
    );

    expect(results.map((result) => [result.check.path, result.ok])).toEqual([
      ["/profile/a-64.jpeg", true],
      ["/profile/a-128.jpeg", true],
    ]);
    expect(requests.every((r) => header(r.init, "x-origin-verify"))).toBe(true);
  });

  it("fails an image the app refuses or serves as something else", async () => {
    const { fetch: fetchImpl } = fakeFetch(
      imageApp({
        "/profile/a-64.jpeg": new Response("", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
      })
    );

    const results = await runPageImageChecks(
      BASE_URL,
      headers,
      options(fetchImpl, 1)
    );

    expect(results.map((result) => result.detail)).toEqual([
      'header content-type lacks "image/"',
      "status 404, expected 200",
    ]);
  });

  it("fails when the page is never served, after retrying", async () => {
    const { fetch: fetchImpl, requests } = fakeFetch(imageApp({}));
    const opts = options(fetchImpl, 3);

    const results = await runPageImageChecks(BASE_URL, {}, opts);

    expect(results).toHaveLength(1);
    expect(results[0]?.ok).toBe(false);
    expect(results[0]?.detail).toBe("page not served");
    expect(requests).toHaveLength(3);
    expect(opts.sleep).toHaveBeenCalledTimes(2);
  });

  it("retries a page request that throws", async () => {
    let calls = 0;
    const flaky = (url: URL, init: RequestInit): Response => {
      calls += 1;
      if (calls === 1) {
        throw new TypeError("fetch failed");
      }
      return imageApp({
        "/profile/a-64.jpeg": jpeg(),
        "/profile/a-128.jpeg": jpeg(),
      })(url, init);
    };
    const fetchImpl = (input: string | URL | Request, init: RequestInit = {}) =>
      Promise.resolve().then(() =>
        flaky(new URL(input instanceof Request ? input.url : input), init)
      );

    const results = await runPageImageChecks(
      BASE_URL,
      headers,
      options(fetchImpl)
    );

    expect(results.every((result) => result.ok)).toBe(true);
  });

  it("fails a page that shows no image", async () => {
    const { fetch: fetchImpl } = fakeFetch(
      () => new Response("<main></main>", { status: 200 })
    );

    const results = await runPageImageChecks(BASE_URL, {}, options(fetchImpl));

    expect(results.map((result) => [result.ok, result.detail])).toEqual([
      [false, "no images found"],
    ]);
  });
});
