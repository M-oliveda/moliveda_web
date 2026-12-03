import {
  CONTACT_ERROR_STATUS,
  CONTACT_RESPONSE_SCHEMA,
} from "@/features/contact/contact-response";
import { CONTACT_REQUEST_SCHEMA } from "@/features/contact/zod";
import { z } from "@/lib/zod";

/** Where the generated description is kept (MASTERPLAN 4.5). */
export const OPENAPI_PATH = "docs/api/openapi.json";

function response(description: string): Record<string, unknown> {
  return {
    description,
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ContactResponse" },
      },
    },
  };
}

/**
 * OpenAPI 3.1 description of `POST /api/v1/contact`, generated from the Zod
 * schemas (`z.toJSONSchema`), so it cannot drift from the code. A test fails
 * when the file in the repository is stale.
 */
export function buildOpenApiDocument(): Record<string, unknown> {
  const statuses = [...new Set(Object.values(CONTACT_ERROR_STATUS))].sort(
    (a, b) => a - b
  );

  return {
    openapi: "3.1.0",
    info: {
      title: "moliveda.dev contact API",
      version: "1.0.0",
      description:
        "Sends a message from the contact form to the site owner. Requests must come from the site's own origin and carry a Cloudflare Turnstile token.",
      license: { name: "AGPL-3.0-only", identifier: "AGPL-3.0-only" },
    },
    servers: [{ url: "https://moliveda.dev" }],
    paths: {
      "/api/v1/contact": {
        post: {
          operationId: "sendContactMessage",
          summary: "Send a contact message",
          parameters: [
            {
              name: "Origin",
              in: "header",
              required: true,
              schema: { type: "string" },
              description: "Must be the site's own origin.",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ContactRequest" },
              },
            },
          },
          responses: {
            "200": response(
              "Sent. A filled honeypot gets the same answer and sends nothing."
            ),
            ...Object.fromEntries(
              statuses.map((status) => [
                String(status),
                response(
                  Object.entries(CONTACT_ERROR_STATUS)
                    .filter(([, value]) => value === status)
                    .map(([code]) => code)
                    .concat(status === 400 ? ["invalid fields"] : [])
                    .join(", ")
                ),
              ])
            ),
          },
        },
      },
    },
    components: {
      schemas: {
        ContactRequest: z.toJSONSchema(CONTACT_REQUEST_SCHEMA, {
          io: "input",
        }),
        ContactResponse: z.toJSONSchema(CONTACT_RESPONSE_SCHEMA),
      },
    },
  };
}
