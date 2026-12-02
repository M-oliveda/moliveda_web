import type {
  IEmailMessage,
  IEmailSender,
} from "@/features/contact/email/email-sender";

export interface IFakeSentEmail {
  readonly id: string;
  readonly idempotencyKey: string;
  readonly message: IEmailMessage;
}

/**
 * Keeps messages in memory instead of sending them (`EMAIL_DRIVER=fake`):
 * local runs, tests, end-to-end tests, development and preview (D24). Like
 * Resend, a repeated idempotency key returns the first id.
 */
export class FakeEmailSender implements IEmailSender {
  readonly #sent: IFakeSentEmail[] = [];

  send(message: IEmailMessage, idempotencyKey: string): Promise<string> {
    const previous = this.#sent.find(
      (email) => email.idempotencyKey === idempotencyKey
    );
    if (previous !== undefined) {
      return Promise.resolve(previous.id);
    }
    const id = `fake-${crypto.randomUUID()}`;
    this.#sent.push({ id, idempotencyKey, message });
    return Promise.resolve(id);
  }

  /** What was "sent", oldest first. */
  get sent(): readonly IFakeSentEmail[] {
    return this.#sent;
  }
}
