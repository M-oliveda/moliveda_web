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
const FAILED = z.object({ name: z.string() }).partial();
// The edge in front of Resend answers in plain text: "error code: 1010".
const EDGE_ERROR = /error code:\s*(\d+)/i;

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
    const providerCode =
      FAILED.safeParse(body).data?.name ?? edgeErrorCode(text);
    throw new EmailSendError("Resend refused the message", {
      status: response.status,
      ...(providerCode === undefined ? {} : { providerCode }),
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
