import { CONTACT_RESPONSE_SCHEMA } from "@/features/contact/contact-response";
import type { ContactField, ContactRequest } from "@/features/contact/zod";

/** Path of the contact API (MASTERPLAN 4.5). */
export const CONTACT_API_PATH = "/api/v1/contact";

/** What the form does next; the client never throws. */
export type ContactSubmitResult =
  | { readonly kind: "sent" }
  | { readonly kind: "invalid"; readonly fields: readonly ContactField[] }
  | { readonly kind: "rateLimited"; readonly retryAfterSeconds: number }
  | { readonly kind: "verification" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "network" };

/** Fallback wait when a `429` has no usable `Retry-After`: the default window. */
const DEFAULT_RETRY_AFTER_SECONDS = 600;

/** Posts the form and maps every answer, or failure, to a result. */
export async function submitContact(
  request: ContactRequest,
  fetchImpl: typeof fetch = (...args) => fetch(...args)
): Promise<ContactSubmitResult> {
  let response: Response;
  try {
    response = await fetchImpl(CONTACT_API_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    return { kind: "network" };
  }

  const body: unknown = await response.json().catch(() => null);
  const parsed = CONTACT_RESPONSE_SCHEMA.safeParse(body);
  if (!parsed.success) {
    return { kind: "unavailable" };
  }
  const answer = parsed.data;
  switch (answer.status) {
    case "sent":
      return { kind: "sent" };
    case "invalid":
      return { kind: "invalid", fields: answer.fields };
    case "error":
      switch (answer.code) {
        case "rate_limited":
          return {
            kind: "rateLimited",
            retryAfterSeconds:
              answer.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS,
          };
        case "turnstile_failed":
          return { kind: "verification" };
        case "unsupported_media_type":
        case "forbidden_origin":
        case "payload_too_large":
        case "invalid_json":
        case "turnstile_unavailable":
        case "send_failed":
          return { kind: "unavailable" };
      }
  }
}
