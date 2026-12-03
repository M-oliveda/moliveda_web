import "server-only";

import { EmailSendError } from "@/features/contact/email/email-sender";
import type {
  IEmailMessage,
  IEmailSender,
} from "@/features/contact/email/email-sender";
import { z } from "@/lib/zod";

/** Resend's send endpoint (resend.com/docs/api-reference/emails/send-email). */
export const RESEND_EMAILS_URL = "https://api.resend.com/emails";

/** MASTERPLAN 4.5: 10 s per attempt. */
export const RESEND_TIMEOUT_MS = 10_000;

/**
 * Resend rejects requests without a `User-Agent` with `403`, error code
 * `1010`, before its API answers (resend.com/docs/api-reference/introduction,
 * "User-Agent"). Direct `fetch` calls must set one.
 */
export const RESEND_USER_AGENT = "moliveda-web (+https://moliveda.dev)";

const SENT = z.object({ id: z.string().min(1) });
// Resend's errors are `{ name, message }`, but some answers (a key that may
// not send from the domain, 403) carry only `message`
// (resend.com/docs/api-reference/errors). Each field is read on its own, so
// a malformed one does not hide the other.
const FAILED = z.object({
  name: z.string().optional().catch(undefined),
  message: z.string().optional().catch(undefined),
});
// The edge in front of Resend answers in plain text: "error code: 1010".
const EDGE_ERROR = /error code:\s*(\d+)/i;
// Resend may quote an address in its message; logs never hold one.
const EMAIL_ADDRESS = /[^\s@<>()"'`]+@[^\s@<>()"'`]+/g;

/** Longest provider message kept, so a long answer cannot flood a log line. */
export const PROVIDER_MESSAGE_MAX_LENGTH = 200;

export interface IResendOptions {
  readonly apiKey: string;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
}

/**
 * Sends through the Resend REST API with an `Idempotency-Key`, so a retried
 * submission is delivered once (Resend replays the first response for 24 h).
 * One retry on network errors and `5xx`; `4xx` answers are final.
 */
export class ResendEmailSender implements IEmailSender {
  readonly #apiKey: string;
  readonly #fetch: typeof fetch;
  readonly #timeoutMs: number;

  constructor(options: IResendOptions) {
    this.#apiKey = options.apiKey;
    // Resolved per call, so instrumentation that wraps `fetch` later still sees it.
    this.#fetch = options.fetch ?? ((...args) => fetch(...args));
    this.#timeoutMs = options.timeoutMs ?? RESEND_TIMEOUT_MS;
  }

  async send(message: IEmailMessage, idempotencyKey: string): Promise<string> {
    try {
      return await this.#attempt(message, idempotencyKey);
    } catch (error) {
      if (error instanceof EmailSendError && !isRetryable(error)) {
        throw error;
      }
      return this.#attempt(message, idempotencyKey);
    }
  }

  async #attempt(
    message: IEmailMessage,
    idempotencyKey: string
  ): Promise<string> {
    let response: Response;
    try {
      response = await this.#fetch(RESEND_EMAILS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.#apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
          "User-Agent": RESEND_USER_AGENT,
        },
        body: JSON.stringify({
          from: message.from,
          to: [message.to],
          reply_to: message.replyTo,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (error) {
      throw new EmailSendError("Resend could not be reached", {
        cause: error,
      });
    }

    const text = await response.text();
    const body = parseJson(text);
    if (response.ok) {
      const sent = SENT.safeParse(body);
      if (sent.success) {
        return sent.data.id;
      }
      throw new EmailSendError("Resend answered without a message id", {
        status: response.status,
      });
    }
    const failed = FAILED.safeParse(body).data;
    const providerCode = failed?.name ?? edgeErrorCode(text);
    const providerMessage = sanitizeProviderMessage(failed?.message);
    throw new EmailSendError("Resend refused the message", {
      status: response.status,
      ...(providerCode === undefined ? {} : { providerCode }),
      ...(providerMessage === undefined ? {} : { providerMessage }),
    });
  }
}

// Network errors have no status; `5xx` may succeed on a second try.
function isRetryable(error: EmailSendError): boolean {
  return error.status === undefined || error.status >= 500;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// A rejection by the edge, not the API, has no JSON `name`; keep its code
// (`edge_1010`) so the log tells the two apart.
function edgeErrorCode(text: string): string | undefined {
  const code = EDGE_ERROR.exec(text)?.[1];
  return code === undefined ? undefined : `edge_${code}`;
}

/**
 * Makes a provider's error text safe to log: email addresses become
 * `<email>`, whitespace collapses and the text is cut to
 * `PROVIDER_MESSAGE_MAX_LENGTH`. Empty text gives `undefined`.
 */
export function sanitizeProviderMessage(
  message: string | undefined
): string | undefined {
  const clean = message
    ?.replace(EMAIL_ADDRESS, "<email>")
    .replace(/\s+/g, " ")
    .trim();
  return clean ? clean.slice(0, PROVIDER_MESSAGE_MAX_LENGTH) : undefined;
}
