import { CONTACT_FIELDS } from "@/features/contact/zod";
import { z } from "@/lib/zod";

/**
 * Every body `POST /api/v1/contact` answers with (MASTERPLAN 4.5), one
 * discriminated union shared by the route, the client and the OpenAPI file.
 */
export const CONTACT_ERROR_CODES = [
  "unsupported_media_type",
  "forbidden_origin",
  "payload_too_large",
  "rate_limited",
  "invalid_json",
  "turnstile_failed",
  "turnstile_unavailable",
  "send_failed",
] as const;

export type ContactErrorCode = (typeof CONTACT_ERROR_CODES)[number];

export const CONTACT_RESPONSE_SCHEMA = z.discriminatedUnion("status", [
  z.object({ status: z.literal("sent"), id: z.string().min(1) }),
  z.object({
    status: z.literal("invalid"),
    // The visitor's fields that failed; other failures are not listed.
    fields: z.array(z.enum(CONTACT_FIELDS)),
  }),
  z.object({
    status: z.literal("error"),
    code: z.enum(CONTACT_ERROR_CODES),
    // Set with `rate_limited`, also sent as `Retry-After`.
    retryAfterSeconds: z.number().int().nonnegative().optional(),
  }),
]);

export type ContactResponseBody = z.infer<typeof CONTACT_RESPONSE_SCHEMA>;

/** HTTP status of each error code. */
export const CONTACT_ERROR_STATUS: Readonly<Record<ContactErrorCode, number>> =
  {
    unsupported_media_type: 415,
    forbidden_origin: 403,
    payload_too_large: 413,
    rate_limited: 429,
    invalid_json: 400,
    turnstile_failed: 403,
    turnstile_unavailable: 503,
    send_failed: 502,
  };
