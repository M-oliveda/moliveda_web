import "server-only";

import { CONTACT_ERROR_STATUS } from "@/features/contact/contact-response";
import type {
  ContactErrorCode,
  ContactResponseBody,
} from "@/features/contact/contact-response";
import { buildContactEmail } from "@/features/contact/email/build-email";
import { EmailSendError } from "@/features/contact/email/email-sender";
import type { IEmailSender } from "@/features/contact/email/email-sender";
import type { ITurnstileVerifier } from "@/features/contact/turnstile/verify-turnstile";
import { CONTACT_FIELDS, CONTACT_REQUEST_SCHEMA } from "@/features/contact/zod";
import type { ContactField } from "@/features/contact/zod";
import { getClientIp, UNKNOWN_CLIENT_IP } from "@/lib/client-ip";
import {
  CORRELATION_ID_HEADER,
  resolveCorrelationId,
} from "@/lib/correlation-id";
import type { IEnv } from "@/lib/env";
import { toLoggableError } from "@/lib/errors";
import type { Logger } from "@/lib/logger";
import { withRequestContext } from "@/lib/logger";
import type { IRateLimiter } from "@/lib/rate-limit";
import { PayloadTooLargeError, readBodyWithLimit } from "@/lib/request-body";

/** MASTERPLAN 4.5: at most 16 KiB, measured in bytes. */
export const CONTACT_BODY_LIMIT_BYTES = 16 * 1024;

export interface IContactDeps {
  readonly env: Pick<
    IEnv,
    "APP_ENV" | "SITE_URL" | "CONTACT_FROM_EMAIL" | "CONTACT_TO_EMAIL"
  >;
  readonly emailSender: IEmailSender;
  readonly turnstile: ITurnstileVerifier;
  readonly rateLimiter: IRateLimiter;
  readonly logger: Logger;
  /** Id of the fake success answered to a filled honeypot. */
  readonly generateId: () => string;
}

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set([
  "localhost",
  "127.0.0.1",
  "[::1]",
]);

/**
 * The `Origin` check (MASTERPLAN 4.5, step 3): only the site itself may post.
 * Local runs also accept loopback origins on any port (Compose, the gate and
 * the end-to-end server). Without a site URL, deployed services refuse.
 */
export function isAllowedOrigin(
  origin: string | null,
  env: Pick<IEnv, "APP_ENV" | "SITE_URL">
): boolean {
  if (origin === null) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (
    env.SITE_URL !== undefined &&
    parsed.origin === new URL(env.SITE_URL).origin
  ) {
    return true;
  }
  return env.APP_ENV === "local" && LOOPBACK_HOSTS.has(parsed.hostname);
}

function isJson(request: Request): boolean {
  // The media type without parameters such as `charset`.
  const mediaType = String(request.headers.get("content-type"))
    .replace(/;.*$/, "")
    .trim()
    .toLowerCase();
  return mediaType === "application/json";
}

/**
 * Handles `POST /api/v1/contact` (MASTERPLAN 4.5): cheap checks first, so an
 * invalid flood costs nothing, then Turnstile, then one email. Never logs the
 * visitor's values, only lengths and ids.
 */
export async function handleContact(
  request: Request,
  deps: IContactDeps
): Promise<Response> {
  const correlationId = resolveCorrelationId(request.headers);
  const logger = withRequestContext(deps.logger, { correlationId });

  function respond(
    body: ContactResponseBody,
    status: number,
    extraHeaders: Record<string, string> = {}
  ): Response {
    return Response.json(body, {
      status,
      headers: {
        "Cache-Control": "no-store",
        [CORRELATION_ID_HEADER]: correlationId,
        ...extraHeaders,
      },
    });
  }

  function fail(
    code: ContactErrorCode,
    extra: { retryAfterSeconds?: number } = {}
  ): Response {
    logger.info({ contactOutcome: code }, "contact submission refused");
    const headers: Record<string, string> =
      extra.retryAfterSeconds === undefined
        ? {}
        : { "Retry-After": String(extra.retryAfterSeconds) };
    return respond(
      { status: "error", code, ...extra },
      CONTACT_ERROR_STATUS[code],
      headers
    );
  }

  if (!isJson(request)) {
    return fail("unsupported_media_type");
  }
  if (!isAllowedOrigin(request.headers.get("origin"), deps.env)) {
    return fail("forbidden_origin");
  }

  let raw: string;
  try {
    raw = await readBodyWithLimit(request, CONTACT_BODY_LIMIT_BYTES);
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      return fail("payload_too_large");
    }
    throw error;
  }

  const clientIp = getClientIp(request.headers, deps.env.APP_ENV);
  const limit = deps.rateLimiter.hit(clientIp);
  if (!limit.allowed) {
    return fail("rate_limited", { retryAfterSeconds: limit.retryAfterSeconds });
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail("invalid_json");
  }

  const parsed = CONTACT_REQUEST_SCHEMA.safeParse(json);
  if (!parsed.success) {
    const fields = new Set<ContactField>();
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((CONTACT_FIELDS as readonly unknown[]).includes(key)) {
        fields.add(key as ContactField);
      }
    }
    logger.info(
      { contactOutcome: "invalid", fields: [...fields] },
      "contact submission invalid"
    );
    return respond({ status: "invalid", fields: [...fields] }, 400);
  }
  const input = parsed.data;
  const sizes = {
    nameLength: input.name.length,
    messageLength: input.message.length,
    submissionId: input.submissionId,
  };

  if (input.website !== "") {
    // Same answer as a real success, so a bot learns nothing (4.5, step 7).
    logger.warn({ contactOutcome: "honeypot", ...sizes }, "honeypot filled");
    return respond({ status: "sent", id: deps.generateId() }, 200);
  }

  const verdict = await deps.turnstile.verify({
    token: input.turnstileToken,
    remoteIp: clientIp === UNKNOWN_CLIENT_IP ? undefined : clientIp,
    idempotencyKey: input.submissionId,
  });
  if (verdict.outcome === "unavailable") {
    logger.error(
      { contactOutcome: "turnstile_unavailable" },
      "Turnstile unreachable"
    );
    return fail("turnstile_unavailable");
  }
  if (verdict.outcome === "rejected") {
    logger.warn(
      { contactOutcome: "turnstile_failed", codes: verdict.codes },
      "Turnstile rejected the token"
    );
    return fail("turnstile_failed");
  }

  const message = buildContactEmail(input, {
    from: deps.env.CONTACT_FROM_EMAIL,
    to: deps.env.CONTACT_TO_EMAIL ?? deps.env.CONTACT_FROM_EMAIL,
  });
  try {
    const id = await deps.emailSender.send(message, input.submissionId);
    logger.info(
      { contactOutcome: "sent", providerMessageId: id, ...sizes },
      "contact message sent"
    );
    return respond({ status: "sent", id }, 200);
  } catch (error) {
    logger.error(
      {
        contactOutcome: "send_failed",
        err: toLoggableError(error),
        ...(error instanceof EmailSendError
          ? {
              providerStatus: error.status,
              providerCode: error.providerCode,
              providerMessage: error.providerMessage,
            }
          : {}),
        ...sizes,
      },
      "contact message not sent"
    );
    return respond({ status: "error", code: "send_failed" }, 502);
  }
}
