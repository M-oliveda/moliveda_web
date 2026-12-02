import "server-only";

import { getClientIp } from "@/lib/client-ip";
import {
  CORRELATION_ID_HEADER,
  resolveCorrelationId,
} from "@/lib/correlation-id";
import type { AppEnv } from "@/lib/env";
import type { Logger } from "@/lib/logger";
import { withRequestContext } from "@/lib/logger";
import type { IRateLimiter } from "@/lib/rate-limit";
import { PayloadTooLargeError, readBodyWithLimit } from "@/lib/request-body";
import { z } from "@/lib/zod";

/** Reports are small; anything larger is not a browser report. */
export const CSP_REPORT_LIMIT_BYTES = 8 * 1024;

/** At most this many violations are logged per request. */
export const MAX_LOGGED_VIOLATIONS = 10;

// `report-uri` (application/csp-report) and the Reporting API
// (application/reports+json), as browsers send them.
const MEDIA_TYPES: ReadonlySet<string> = new Set([
  "application/csp-report",
  "application/reports+json",
  "application/json",
]);

const TEXT = z.string().max(2048).optional();
const LINE = z.number().int().nonnegative().optional();

const LEGACY_REPORT = z.object({
  "csp-report": z.object({
    "document-uri": TEXT,
    "violated-directive": TEXT,
    "effective-directive": TEXT,
    "blocked-uri": TEXT,
    disposition: TEXT,
    "source-file": TEXT,
    "line-number": LINE,
  }),
});

const REPORTING_API = z.array(
  z.object({
    type: z.string(),
    body: z
      .object({
        documentURL: TEXT,
        effectiveDirective: TEXT,
        blockedURL: TEXT,
        disposition: TEXT,
        sourceFile: TEXT,
        lineNumber: LINE,
      })
      .partial(),
  })
);

/** One violation as it is logged: no query strings, no fragments. */
export interface ICspViolation {
  readonly documentUrl: string | undefined;
  readonly directive: string | undefined;
  readonly blockedUrl: string | undefined;
  readonly disposition: string | undefined;
  readonly sourceFile: string | undefined;
  readonly lineNumber: number | undefined;
}

/**
 * Drops the query and fragment of a URL, which may hold visitor data. Values
 * such as `inline` or `eval` are kept as they are.
 */
export function stripUrl(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    return value.slice(0, 64);
  }
}

/** Reads the violations of either report format; `null` if neither. */
export function parseCspReport(json: unknown): ICspViolation[] | null {
  const legacy = LEGACY_REPORT.safeParse(json);
  if (legacy.success) {
    const report = legacy.data["csp-report"];
    return [
      {
        documentUrl: stripUrl(report["document-uri"]),
        directive:
          report["effective-directive"] ?? report["violated-directive"],
        blockedUrl: stripUrl(report["blocked-uri"]),
        disposition: report.disposition,
        sourceFile: stripUrl(report["source-file"]),
        lineNumber: report["line-number"],
      },
    ];
  }
  const reports = REPORTING_API.safeParse(json);
  if (reports.success) {
    return reports.data
      .filter((report) => report.type === "csp-violation")
      .map(({ body }) => ({
        documentUrl: stripUrl(body.documentURL),
        directive: body.effectiveDirective,
        blockedUrl: stripUrl(body.blockedURL),
        disposition: body.disposition,
        sourceFile: stripUrl(body.sourceFile),
        lineNumber: body.lineNumber,
      }));
  }
  return null;
}

export interface ICspReportDeps {
  readonly appEnv: AppEnv;
  readonly rateLimiter: IRateLimiter;
  readonly logger: Logger;
}

/**
 * `POST /api/v1/csp-report` (MASTERPLAN 4.8): rate and size limited, each
 * violation logged at `warn`, `204` with no body.
 */
export async function handleCspReport(
  request: Request,
  deps: ICspReportDeps
): Promise<Response> {
  const correlationId = resolveCorrelationId(request.headers);
  const logger = withRequestContext(deps.logger, { correlationId });
  function status(code: number): Response {
    return new Response(null, {
      status: code,
      headers: {
        "Cache-Control": "no-store",
        [CORRELATION_ID_HEADER]: correlationId,
      },
    });
  }

  const mediaType = String(request.headers.get("content-type"))
    .replace(/;.*$/, "")
    .trim()
    .toLowerCase();
  if (!MEDIA_TYPES.has(mediaType)) {
    return status(415);
  }
  if (
    !deps.rateLimiter.hit(getClientIp(request.headers, deps.appEnv)).allowed
  ) {
    return status(429);
  }

  let raw: string;
  try {
    raw = await readBodyWithLimit(request, CSP_REPORT_LIMIT_BYTES);
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      return status(413);
    }
    throw error;
  }

  let violations: ICspViolation[] | null;
  try {
    violations = parseCspReport(JSON.parse(raw));
  } catch {
    violations = null;
  }
  if (violations === null) {
    return status(400);
  }
  for (const violation of violations.slice(0, MAX_LOGGED_VIOLATIONS)) {
    logger.warn({ cspViolation: violation }, "CSP violation");
  }
  return status(204);
}
