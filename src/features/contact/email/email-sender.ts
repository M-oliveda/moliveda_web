/** A message ready for the email provider (MASTERPLAN 4.5). */
export interface IEmailMessage {
  readonly from: string;
  readonly to: string;
  readonly replyTo: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/** Port for sending email; Resend and a fake implement it. */
export interface IEmailSender {
  /**
   * Sends `message` once per `idempotencyKey` and returns the provider's
   * message id. Throws `EmailSendError` on failure.
   */
  send(message: IEmailMessage, idempotencyKey: string): Promise<string>;
}

/** The provider refused or could not be reached. Holds no visitor data. */
export class EmailSendError extends Error {
  /** HTTP status from the provider, when it answered. */
  readonly status: number | undefined;
  /** The provider's error name (for example `validation_error`), when given. */
  readonly providerCode: string | undefined;
  /**
   * The provider's error text with email addresses removed, when given. It
   * names the cause when there is no code (for example a key that may not
   * send from the domain).
   */
  readonly providerMessage: string | undefined;

  constructor(
    message: string,
    details: {
      readonly status?: number;
      readonly providerCode?: string;
      readonly providerMessage?: string;
      readonly cause?: unknown;
    } = {}
  ) {
    super(message, { cause: details.cause });
    this.name = "EmailSendError";
    this.status = details.status;
    this.providerCode = details.providerCode;
    this.providerMessage = details.providerMessage;
  }
}
