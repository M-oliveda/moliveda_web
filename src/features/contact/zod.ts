import { LOCALES } from "@/i18n/routing";
import { z } from "@/lib/zod";

/**
 * The contact request (MASTERPLAN 4.5), shared by the form and the API so the
 * client and the server validate the same rules.
 */
export const CONTACT_LIMITS = {
  nameMax: 100,
  emailMax: 254,
  messageMin: 10,
  messageMax: 4000,
  // Cloudflare's documented maximum token length.
  tokenMax: 2048,
  honeypotMax: 200,
} as const;

// No CR or LF: the name goes into the email subject.
const SINGLE_LINE = /^[^\r\n]*$/;

/** The fields a visitor types. */
export const CONTACT_FIELDS_SCHEMA = z.object({
  name: z.string().trim().min(1).max(CONTACT_LIMITS.nameMax).regex(SINGLE_LINE),
  email: z.string().trim().max(CONTACT_LIMITS.emailMax).pipe(z.email()),
  message: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.messageMin)
    .max(CONTACT_LIMITS.messageMax),
});

export type ContactFields = z.infer<typeof CONTACT_FIELDS_SCHEMA>;

export type ContactField = keyof ContactFields;

export const CONTACT_FIELDS = ["name", "email", "message"] as const;

/** The JSON body of `POST /api/v1/contact`. */
export const CONTACT_REQUEST_SCHEMA = CONTACT_FIELDS_SCHEMA.extend({
  locale: z.enum(LOCALES),
  // Honeypot: hidden from people, so it must stay empty (checked by the
  // service, which answers a filled one like a success).
  website: z.string().max(CONTACT_LIMITS.honeypotMax),
  turnstileToken: z.string().min(1).max(CONTACT_LIMITS.tokenMax),
  // Client-generated; the Resend idempotency key of this submission.
  submissionId: z.uuid(),
});

export type ContactRequest = z.infer<typeof CONTACT_REQUEST_SCHEMA>;
