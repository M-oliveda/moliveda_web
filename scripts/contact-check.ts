/**
 * Contact delivery check (docs/runbooks/contact-delivery.md). Read-only by
 * default: the public site answers, the contact route refuses a wrong content
 * type (nothing is sent), Resend's API is reachable from this network, and,
 * with a full-access key, the sending domain is verified. `--send` also sends
 * one real email built like the app's (`resend-email-sender.ts`), which proves
 * the key may send from the domain.
 *
 *   node scripts/contact-check.ts [--send]
 *
 * Environment: `RESEND_API_KEY` (domain check and `--send`), `CONTACT_TO_EMAIL`
 * (`--send`), `CONTACT_FROM_EMAIL` (default `contact@moliveda.dev`), `SITE_URL`
 * (default `https://moliveda.dev`). Keys and addresses are never printed.
 */

/** Must match `RESEND_USER_AGENT` in `resend-email-sender.ts` (tested). */
export const CHECK_USER_AGENT = "moliveda-web (+https://moliveda.dev)";
export const RESEND_API_URL = "https://api.resend.com";
export const DEFAULT_SITE_URL = "https://moliveda.dev";
export const DEFAULT_FROM_EMAIL = "contact@moliveda.dev";
const TIMEOUT_MS = 10_000;
const BODY_PREVIEW_LENGTH = 160;

/** `info` results are skipped or informative checks; they never fail the run. */
export type CheckStatus = "pass" | "fail" | "info";

export interface ICheckResult {
  readonly name: string;
  readonly status: CheckStatus;
  readonly detail: string;
}

export interface IContactCheckConfig {
  readonly siteUrl: string;
  readonly fromEmail: string;
  readonly apiKey: string | undefined;
  readonly toEmail: string | undefined;
  readonly send: boolean;
}

/** Thrown when the check cannot run at all (bad arguments). */
export class ContactCheckConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContactCheckConfigError";
  }
}

interface IFetched {
  readonly response: Response;
  readonly text: string;
  readonly json: unknown;
}

const EMAIL_ADDRESS = /[^\s@<>()"'`]+@[^\s@<>()"'`]+/g;
const RESEND_KEY = /re_[A-Za-z0-9_]{8,}/g;

/** Removes email addresses and Resend keys a provider may echo back. */
export function redact(text: string): string {
  return text.replace(EMAIL_ADDRESS, "<email>").replace(RESEND_KEY, "<key>");
}

function emptyAsUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Reads the arguments and environment. Only `--send` is accepted. */
export function readConfig(
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>>
): IContactCheckConfig {
  const unknown = args.filter((arg) => arg !== "--send");
  if (unknown.length > 0) {
    throw new ContactCheckConfigError(
      "usage: node scripts/contact-check.ts [--send]"
    );
  }
  const siteUrl = emptyAsUndefined(env.SITE_URL) ?? DEFAULT_SITE_URL;
  if (!/^https?:\/\/[^/\s]+$/.test(siteUrl.replace(/\/$/, ""))) {
    throw new ContactCheckConfigError("SITE_URL must be an origin, no path");
  }
  return {
    siteUrl: siteUrl.replace(/\/$/, ""),
    fromEmail: emptyAsUndefined(env.CONTACT_FROM_EMAIL) ?? DEFAULT_FROM_EMAIL,
    apiKey: emptyAsUndefined(env.RESEND_API_KEY),
    toEmail: emptyAsUndefined(env.CONTACT_TO_EMAIL),
    send: args.includes("--send"),
  };
}

function field(json: unknown, name: string): string | undefined {
  if (typeof json !== "object" || json === null) {
    return undefined;
  }
  const value = (json as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
}

/**
 * What answered and why, without secrets: the status, the edge headers that
 * tell a Cloudflare block from an API error, and Resend's error name and
 * message, or the start of a non-JSON body.
 */
export function describeResponse({ response, text, json }: IFetched): string {
  const header = (name: string): string => response.headers.get(name) ?? "-";
  const parts = [
    `status=${String(response.status)}`,
    `content-type=${header("content-type")}`,
    `server=${header("server")}`,
    `cf-ray=${header("cf-ray")}`,
  ];
  if (response.headers.has("cf-mitigated")) {
    parts.push(`cf-mitigated=${header("cf-mitigated")}`);
  }
  const name = field(json, "name");
  const message = field(json, "message");
  if (name !== undefined) {
    parts.push(`name=${name}`);
  }
  if (message !== undefined) {
    parts.push(`message="${redact(message)}"`);
  }
  if (json === null) {
    const edgeCode = /error code:\s*(\d+)/i.exec(text)?.[1];
    if (edgeCode !== undefined) {
      parts.push(`edge-code=${edgeCode}`);
    }
    const preview = redact(text.slice(0, BODY_PREVIEW_LENGTH))
      .replace(/\s+/g, " ")
      .trim();
    parts.push(`body="${preview}"`);
  }
  return parts.join(" ");
}

async function fetchText(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit = {}
): Promise<IFetched> {
  const response = await fetchImpl(url, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Not JSON: an edge page or plain text, described by `describeResponse`.
  }
  return { response, text, json };
}

// `Error.prototype.toString` gives "Name: message".
function errorDetail(error: unknown): string {
  return String(error);
}

type Check = (
  config: IContactCheckConfig,
  fetchImpl: typeof fetch
) => Promise<ICheckResult[]>;

const siteProbes: Check = async (config, fetchImpl) => {
  const results: ICheckResult[] = [];
  for (const path of ["/health", "/ready"]) {
    const name = `site ${path}`;
    try {
      const fetched = await fetchText(fetchImpl, `${config.siteUrl}${path}`);
      results.push(
        fetched.response.status === 200
          ? { name, status: "pass", detail: "200" }
          : { name, status: "fail", detail: describeResponse(fetched) }
      );
    } catch (error) {
      results.push({ name, status: "fail", detail: errorDetail(error) });
    }
  }
  return results;
};

// The route answers 415 before Turnstile or Resend, so nothing is sent.
const contactRoute: Check = async (config, fetchImpl) => {
  const name = "contact route refuses text/plain";
  const fetched = await fetchText(
    fetchImpl,
    `${config.siteUrl}/api/v1/contact`,
    {
      method: "POST",
      headers: { "Content-Type": "text/plain", Origin: config.siteUrl },
      body: "contact-check",
    }
  );
  return [
    fetched.response.status === 415
      ? { name, status: "pass", detail: "415" }
      : { name, status: "fail", detail: describeResponse(fetched) },
  ];
};

// A made-up key must reach Resend's API and get its own 401 JSON; anything
// else means something in front of the API refused this network.
const resendReachable: Check = async (_config, fetchImpl) => {
  const name = "resend API reachable";
  const fetched = await fetchText(fetchImpl, `${RESEND_API_URL}/emails`, {
    method: "POST",
    headers: {
      Authorization: "Bearer re_contact_check_invalid",
      "Content-Type": "application/json",
      "User-Agent": CHECK_USER_AGENT,
    },
    body: "{}",
  });
  return [
    fetched.response.status === 401 && field(fetched.json, "name") !== undefined
      ? { name, status: "pass", detail: "401 from the API" }
      : { name, status: "fail", detail: describeResponse(fetched) },
  ];
};

interface IDomain {
  readonly name: string;
  readonly status: string;
}

function domains(json: unknown): IDomain[] | undefined {
  if (typeof json !== "object" || json === null) {
    return undefined;
  }
  const data = (json as Record<string, unknown>).data;
  if (!Array.isArray(data)) {
    return undefined;
  }
  return data.flatMap((entry: unknown) => {
    const domainName = field(entry, "name");
    const status = field(entry, "status");
    return domainName !== undefined && status !== undefined
      ? [{ name: domainName, status }]
      : [];
  });
}

const sendingDomain: Check = async (config, fetchImpl) => {
  const name = "resend sending domain";
  if (config.apiKey === undefined) {
    return [{ name, status: "info", detail: "skipped: no RESEND_API_KEY" }];
  }
  const fetched = await fetchText(fetchImpl, `${RESEND_API_URL}/domains`, {
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "User-Agent": CHECK_USER_AGENT,
    },
  });
  if (field(fetched.json, "name") === "restricted_api_key") {
    return [
      {
        name,
        status: "info",
        detail: "the key is send-only and cannot list domains; --send tests it",
      },
    ];
  }
  const list = fetched.response.ok ? domains(fetched.json) : undefined;
  if (list === undefined) {
    return [{ name, status: "fail", detail: describeResponse(fetched) }];
  }
  const wanted = config.fromEmail.split("@")[1] ?? "";
  const domain = list.find((entry) => entry.name === wanted);
  if (domain === undefined) {
    return [
      { name, status: "fail", detail: `${wanted} is not in the account` },
    ];
  }
  return [
    domain.status === "verified"
      ? { name, status: "pass", detail: `${wanted} verified` }
      : { name, status: "fail", detail: `${wanted} is ${domain.status}` },
  ];
};

const testEmail: Check = async (config, fetchImpl) => {
  const name = "resend test email";
  if (!config.send) {
    return [{ name, status: "info", detail: "skipped: pass --send" }];
  }
  if (config.apiKey === undefined || config.toEmail === undefined) {
    return [
      {
        name,
        status: "fail",
        detail: "--send needs RESEND_API_KEY and CONTACT_TO_EMAIL",
      },
    ];
  }
  const stamp = new Date().toISOString();
  const fetched = await fetchText(fetchImpl, `${RESEND_API_URL}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
      "User-Agent": CHECK_USER_AGENT,
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [config.toEmail],
      subject: `[contact-check] Resend delivery test ${stamp}`,
      text: `Sent by scripts/contact-check.ts at ${stamp}. Safe to delete.`,
    }),
  });
  const id = field(fetched.json, "id");
  return [
    fetched.response.ok && id !== undefined
      ? { name, status: "pass", detail: `id=${id}` }
      : { name, status: "fail", detail: describeResponse(fetched) },
  ];
};

const CHECKS: readonly (readonly [string, Check])[] = [
  ["site probes", siteProbes],
  ["contact route refuses text/plain", contactRoute],
  ["resend API reachable", resendReachable],
  ["resend sending domain", sendingDomain],
  ["resend test email", testEmail],
];

/** Runs every check in order; a check that throws fails on its own. */
export async function runContactChecks(
  config: IContactCheckConfig,
  fetchImpl: typeof fetch
): Promise<ICheckResult[]> {
  const results: ICheckResult[] = [];
  for (const [name, check] of CHECKS) {
    try {
      results.push(...(await check(config, fetchImpl)));
    } catch (error) {
      results.push({ name, status: "fail", detail: errorDetail(error) });
    }
  }
  return results;
}

export function formatResult(result: ICheckResult): string {
  return `${result.status.toUpperCase().padEnd(4)}  ${result.name}: ${result.detail}`;
}

async function main(): Promise<void> {
  const config = readConfig(process.argv.slice(2), process.env);
  const results = await runContactChecks(config, fetch);
  for (const result of results) {
    (result.status === "fail" ? console.error : console.warn)(
      formatResult(result)
    );
  }
  if (results.some((result) => result.status === "fail")) {
    console.error(`Contact check failed for ${config.siteUrl}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
