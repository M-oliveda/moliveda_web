/**
 * Post-deploy smoke test (MASTERPLAN 10.2 step 6). Gated environments: the probes answer
 * without credentials, `/` answers 401 without them and redirects to `/en` with them, `/en`
 * is served, and every response carries `X-Robots-Tag`. Production candidate: the probes
 * answer, `/` answers 403 without the origin header and redirects to `/en` with it, and `/en`
 * is served. Public site (after production traffic moves): `https://moliveda.dev` answers through
 * Cloudflare in every locale with the production headers, and the `www` and `http` variants
 * redirect to it. The candidate and the public site also load every image `/en` shows.
 *
 *   node scripts/deploy/smoke.ts <gated|production|public> <base URL>
 *
 * Credentials and the origin secret come from `process.env` and are never printed.
 */
export type SmokeMode = "gated" | "production" | "public";

export interface ISmokeCheck {
  readonly name: string;
  readonly path: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly expectStatus: number;
  /** Response headers that must be present and contain these values (case-insensitive). */
  readonly expectHeaders?: readonly IExpectedHeader[];
  /** Response headers that must be missing. */
  readonly expectAbsentHeaders?: readonly string[];
}

export interface IExpectedHeader {
  readonly name: string;
  readonly contains: string;
}

export interface ISmokeResult {
  readonly check: ISmokeCheck;
  readonly ok: boolean;
  readonly detail: string;
}

export interface ISmokeSecrets {
  readonly basicAuthUsername?: string | undefined;
  readonly basicAuthPassword?: string | undefined;
  readonly originSecret?: string | undefined;
}

export interface ISmokeOptions {
  readonly fetch: typeof fetch;
  readonly attempts: number;
  readonly delayMs: number;
  readonly sleep: (ms: number) => Promise<void>;
}

/** Thrown when the smoke test cannot run at all (bad arguments or missing secrets). */
export class SmokeConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SmokeConfigError";
  }
}

const NOINDEX: IExpectedHeader = { name: "x-robots-tag", contains: "noindex" };

// `/` negotiates the locale (MASTERPLAN 4.1); asking for English makes the target fixed.
const ENGLISH = { "accept-language": "en" } as const;
const TO_ENGLISH: IExpectedHeader = { name: "location", contains: "/en" };

function probes(): ISmokeCheck[] {
  return ["/health", "/ready"].map((path) => ({
    name: `${path} answers`,
    path,
    headers: {},
    expectStatus: 200,
  }));
}

/** Checks of a run.app URL: a gated environment or the production candidate. */
export function smokeChecks(
  mode: Exclude<SmokeMode, "public">,
  secrets: ISmokeSecrets
): ISmokeCheck[] {
  if (mode === "gated") {
    const { basicAuthUsername, basicAuthPassword } = secrets;
    if (!basicAuthUsername || !basicAuthPassword) {
      throw new SmokeConfigError(
        "BASIC_AUTH_USERNAME and BASIC_AUTH_PASSWORD are required"
      );
    }
    const authorization = `Basic ${Buffer.from(
      `${basicAuthUsername}:${basicAuthPassword}`
    ).toString("base64")}`;
    return [
      ...probes().map((check) => ({ ...check, expectHeaders: [NOINDEX] })),
      {
        name: "/ asks for credentials",
        path: "/",
        headers: {},
        expectStatus: 401,
        expectHeaders: [NOINDEX],
      },
      {
        name: "/ redirects to a locale with credentials",
        path: "/",
        headers: { authorization, ...ENGLISH },
        expectStatus: 307,
        expectHeaders: [NOINDEX, TO_ENGLISH],
      },
      {
        name: "/en is served with credentials",
        path: "/en",
        headers: { authorization },
        expectStatus: 200,
        expectHeaders: [NOINDEX],
      },
    ];
  }
  if (!secrets.originSecret) {
    throw new SmokeConfigError("ORIGIN_VERIFY_SECRET is required");
  }
  return [
    ...probes(),
    {
      name: "/ is refused without the origin header",
      path: "/",
      headers: {},
      expectStatus: 403,
    },
    {
      name: "/ redirects to a locale with the origin header",
      path: "/",
      headers: { "x-origin-verify": secrets.originSecret, ...ENGLISH },
      expectStatus: 307,
      expectHeaders: [TO_ENGLISH],
    },
    {
      name: "/en is served with the origin header",
      path: "/en",
      headers: { "x-origin-verify": secrets.originSecret },
      expectStatus: 200,
    },
  ];
}

const LOCALES = ["en", "es", "pt", "fr"] as const;

// Every response that crossed Cloudflare carries a ray id.
const THROUGH_CLOUDFLARE: IExpectedHeader = { name: "cf-ray", contains: "" };

/**
 * Checks of the public site through Cloudflare (MASTERPLAN 10.6). They do not
 * depend on the release, so a page Cloudflare still serves from its cache
 * passes too. No secret is needed: Cloudflare adds the origin header itself.
 */
export function publicChecks(baseUrl: string): ISmokeCheck[] {
  const site = new URL(baseUrl);
  const www = new URL(`https://www.${site.host}/en?smoke=1`);
  const http = new URL(`http://${site.host}/en`);
  const pages: ISmokeCheck[] = LOCALES.map((locale) => ({
    name: `/${locale} is served through Cloudflare`,
    path: `/${locale}`,
    headers: {},
    expectStatus: 200,
    expectHeaders: [THROUGH_CLOUDFLARE],
  }));
  const files: ISmokeCheck[] = [
    "/sitemap.xml",
    "/robots.txt",
    "/.well-known/security.txt",
  ].map((path) => ({
    name: `${path} is served`,
    path,
    headers: {},
    expectStatus: 200,
  }));
  return [
    ...probes().map((check) => ({
      ...check,
      expectHeaders: [THROUGH_CLOUDFLARE],
    })),
    {
      name: "/ redirects to a locale",
      path: "/",
      headers: ENGLISH,
      expectStatus: 307,
      expectHeaders: [TO_ENGLISH],
    },
    ...pages,
    {
      name: "/en has the production headers",
      path: "/en",
      headers: {},
      expectStatus: 200,
      expectHeaders: [
        { name: "content-security-policy", contains: "frame-ancestors 'none'" },
        { name: "strict-transport-security", contains: "max-age=" },
      ],
      expectAbsentHeaders: [
        "content-security-policy-report-only",
        "x-robots-tag",
      ],
    },
    ...files,
    {
      name: "www redirects to the apex, keeping path and query",
      path: www.href,
      headers: {},
      expectStatus: 301,
      expectHeaders: [
        { name: "location", contains: `https://${site.host}/en?smoke=1` },
      ],
    },
    {
      name: "http redirects to https",
      path: http.href,
      headers: {},
      expectStatus: 301,
      expectHeaders: [
        { name: "location", contains: `https://${site.host}/en` },
      ],
    },
  ];
}

function evaluate(check: ISmokeCheck, response: Response): ISmokeResult {
  if (response.status !== check.expectStatus) {
    return {
      check,
      ok: false,
      detail: `status ${String(response.status)}, expected ${String(check.expectStatus)}`,
    };
  }
  for (const expected of check.expectHeaders ?? []) {
    const value = response.headers.get(expected.name);
    if (!value?.toLowerCase().includes(expected.contains)) {
      return {
        check,
        ok: false,
        detail: `header ${expected.name} lacks "${expected.contains}"`,
      };
    }
  }
  for (const name of check.expectAbsentHeaders ?? []) {
    if (response.headers.has(name)) {
      return { check, ok: false, detail: `unexpected header ${name}` };
    }
  }
  return { check, ok: true, detail: `status ${String(response.status)}` };
}

/**
 * Runs each check, retrying a failing one (cold starts, a revision that is still becoming
 * ready) up to `attempts` times. Redirects are never followed.
 */
export async function runChecks(
  baseUrl: string,
  checks: readonly ISmokeCheck[],
  options: ISmokeOptions
): Promise<ISmokeResult[]> {
  const results: ISmokeResult[] = [];
  for (const check of checks) {
    let result: ISmokeResult = { check, ok: false, detail: "not run" };
    for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
      try {
        const response = await options.fetch(new URL(check.path, baseUrl), {
          headers: check.headers,
          redirect: "manual",
          cache: "no-store",
        });
        result = evaluate(check, response);
      } catch (error) {
        result = {
          check,
          ok: false,
          detail: error instanceof Error ? error.name : "request failed",
        };
      }
      if (result.ok) {
        break;
      }
      if (attempt < options.attempts) {
        await options.sleep(options.delayMs);
      }
    }
    results.push(result);
  }
  return results;
}

/** The page whose images are checked: the default locale's home page. */
export const IMAGE_PAGE = "/en";

const IMG_TAG = /<img\b[^>]*>/gi;
const IMG_ATTRIBUTE = /\s(src|srcset)="([^"]*)"/gi;

/**
 * Same-origin image paths of an HTML page: every `<img>` `src` and each
 * `srcset` candidate, deduplicated, in page order. External, protocol-relative
 * and `data:` URLs are left out.
 */
export function extractImagePaths(html: string): string[] {
  const paths = new Set<string>();
  for (const [tag] of html.matchAll(IMG_TAG)) {
    for (const [, name, value] of tag.matchAll(IMG_ATTRIBUTE)) {
      const decoded = (value ?? "").replaceAll("&amp;", "&");
      const candidates =
        name?.toLowerCase() === "srcset"
          ? decoded.split(",").map((entry) => entry.trim().split(/\s+/)[0])
          : [decoded];
      for (const candidate of candidates) {
        if (candidate?.startsWith("/") && !candidate.startsWith("//")) {
          paths.add(candidate);
        }
      }
    }
  }
  return [...paths];
}

/** One check per image path: served, and served as an image. */
export function imageChecks(
  paths: readonly string[],
  headers: Readonly<Record<string, string>>
): ISmokeCheck[] {
  return paths.map((path) => ({
    name: `${IMAGE_PAGE} image is served`,
    path,
    headers,
    expectStatus: 200,
    expectHeaders: [{ name: "content-type", contains: "image/" }],
  }));
}

/**
 * Loads `IMAGE_PAGE` (retrying like `runChecks`) and checks every image it
 * shows. Catches images that only fail in production, such as the Next.js
 * image optimizer being refused by the origin guard (D34). A page that is not
 * served or shows no image fails.
 */
export async function runPageImageChecks(
  baseUrl: string,
  headers: Readonly<Record<string, string>>,
  options: ISmokeOptions
): Promise<ISmokeResult[]> {
  const pageCheck: ISmokeCheck = {
    name: `${IMAGE_PAGE} lists its images`,
    path: IMAGE_PAGE,
    headers,
    expectStatus: 200,
  };
  let html: string | null = null;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    try {
      const response = await options.fetch(new URL(IMAGE_PAGE, baseUrl), {
        headers,
        redirect: "manual",
        cache: "no-store",
      });
      if (response.status === 200) {
        html = await response.text();
        break;
      }
    } catch {
      // Retried below, like any other check.
    }
    if (attempt < options.attempts) {
      await options.sleep(options.delayMs);
    }
  }
  if (html === null) {
    return [{ check: pageCheck, ok: false, detail: "page not served" }];
  }
  const paths = extractImagePaths(html);
  if (paths.length === 0) {
    return [{ check: pageCheck, ok: false, detail: "no images found" }];
  }
  return runChecks(baseUrl, imageChecks(paths, headers), options);
}

export function formatResult(result: ISmokeResult): string {
  return `${result.ok ? "ok  " : "FAIL"} GET ${result.check.path}: ${result.check.name} (${result.detail})`;
}

export function parseArguments(args: readonly string[]): {
  readonly mode: SmokeMode;
  readonly baseUrl: string;
} {
  const [mode, baseUrl] = args;
  if (
    (mode !== "gated" && mode !== "production" && mode !== "public") ||
    !baseUrl
  ) {
    throw new SmokeConfigError(
      "usage: node scripts/deploy/smoke.ts <gated|production|public> <base URL>"
    );
  }
  if (mode === "public") {
    // The public site, never a run.app URL (that one refuses without the origin header).
    if (
      !/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(baseUrl) ||
      baseUrl.endsWith(".run.app")
    ) {
      throw new SmokeConfigError(
        "the base URL must be the https site URL, without a path"
      );
    }
    return { mode, baseUrl };
  }
  if (!/^https:\/\/[a-z0-9.-]+\.run\.app$/.test(baseUrl)) {
    throw new SmokeConfigError("the base URL must be an https run.app URL");
  }
  return { mode, baseUrl };
}

async function main(): Promise<void> {
  const { mode, baseUrl } = parseArguments(process.argv.slice(2));
  const checks =
    mode === "public"
      ? publicChecks(baseUrl)
      : smokeChecks(mode, {
          basicAuthUsername: process.env.BASIC_AUTH_USERNAME,
          basicAuthPassword: process.env.BASIC_AUTH_PASSWORD,
          originSecret: process.env.ORIGIN_VERIFY_SECRET,
        });
  const options: ISmokeOptions = {
    fetch,
    attempts: 10,
    delayMs: 3000,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
  const results = await runChecks(baseUrl, checks, options);
  // Gated environments have no origin guard, so only the production candidate
  // (with the origin header) and the public site check the page's images.
  if (mode !== "gated") {
    const originSecret = process.env.ORIGIN_VERIFY_SECRET;
    const imageHeaders: Record<string, string> =
      mode === "production" && originSecret
        ? { "x-origin-verify": originSecret }
        : {};
    results.push(...(await runPageImageChecks(baseUrl, imageHeaders, options)));
  }
  for (const result of results) {
    (result.ok ? console.warn : console.error)(formatResult(result));
  }
  if (results.some((result) => !result.ok)) {
    console.error(`Smoke test failed for ${baseUrl}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
