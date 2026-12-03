// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  buildContactEmail,
  escapeHtml,
} from "@/features/contact/email/build-email";
import { createEmailSender } from "@/features/contact/email/create-email-sender";
import { EmailSendError } from "@/features/contact/email/email-sender";
import { FakeEmailSender } from "@/features/contact/email/fake-email-sender";
import {
  PROVIDER_MESSAGE_MAX_LENGTH,
  RESEND_EMAILS_URL,
  RESEND_USER_AGENT,
  ResendEmailSender,
  sanitizeProviderMessage,
} from "@/features/contact/email/resend-email-sender";
import { server, setupMswServer } from "@/test/msw";

setupMswServer();

const MESSAGE = buildContactEmail(
  {
    name: "Ana <b>",
    email: "ana@example.com",
    message: "Hello & welcome\nSecond line",
    locale: "pt",
  },
  { from: "contact@moliveda.dev", to: "owner@example.com" }
);

describe("buildContactEmail", () => {
  it("writes to the owner with the visitor as reply-to", () => {
    expect(MESSAGE).toMatchObject({
      from: "Portfolio <contact@moliveda.dev>",
      to: "owner@example.com",
      replyTo: "ana@example.com",
      subject: "New message from Ana <b>",
    });
    expect(MESSAGE.text).toContain("Language: pt\n\nHello & welcome");
  });

  it("escapes every visitor value in the HTML body", () => {
    expect(MESSAGE.html).toContain("Ana &lt;b&gt;");
    expect(MESSAGE.html).toContain("Hello &amp; welcome<br>Second line");
    expect(MESSAGE.html).not.toContain("<b>");
    expect(escapeHtml(`"'`)).toBe("&quot;&#39;");
  });
});

describe("ResendEmailSender", () => {
  it("sends once with the idempotency key and returns the id", async () => {
    const seen: Request[] = [];
    server.use(
      http.post(RESEND_EMAILS_URL, ({ request }) => {
        seen.push(request.clone());
        return HttpResponse.json({ id: "re_123" });
      })
    );

    const id = await new ResendEmailSender({ apiKey: "re_key" }).send(
      MESSAGE,
      "submission-1"
    );

    expect(id).toBe("re_123");
    expect(seen).toHaveLength(1);
    const request = seen[0]!;
    expect(request.headers.get("authorization")).toBe("Bearer re_key");
    expect(request.headers.get("idempotency-key")).toBe("submission-1");
    // Without it Resend's edge answers 403, error code 1010.
    expect(request.headers.get("user-agent")).toBe(RESEND_USER_AGENT);
    expect(await request.json()).toEqual({
      from: MESSAGE.from,
      to: ["owner@example.com"],
      reply_to: "ana@example.com",
      subject: MESSAGE.subject,
      text: MESSAGE.text,
      html: MESSAGE.html,
    });
  });

  it("retries once after a 5xx", async () => {
    let calls = 0;
    server.use(
      http.post(RESEND_EMAILS_URL, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(
              { name: "internal_server_error" },
              { status: 500 }
            )
          : HttpResponse.json({ id: "re_retry" });
      })
    );

    await expect(
      new ResendEmailSender({ apiKey: "re_key" }).send(MESSAGE, "k")
    ).resolves.toBe("re_retry");
    expect(calls).toBe(2);
  });

  it("retries once after a network error, then gives up", async () => {
    let calls = 0;
    server.use(
      http.post(RESEND_EMAILS_URL, () => {
        calls += 1;
        return HttpResponse.error();
      })
    );

    const error: unknown = await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught);

    expect(calls).toBe(2);
    expect(error).toBeInstanceOf(EmailSendError);
    expect((error as EmailSendError).status).toBeUndefined();
  });

  it("does not retry a 4xx and keeps the provider code", async () => {
    let calls = 0;
    server.use(
      http.post(RESEND_EMAILS_URL, () => {
        calls += 1;
        return HttpResponse.json(
          { name: "validation_error", message: "Invalid `to` field" },
          { status: 422 }
        );
      })
    );

    const error = (await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught)) as EmailSendError;

    expect(calls).toBe(1);
    expect(error.status).toBe(422);
    expect(error.providerCode).toBe("validation_error");
  });

  it("fails on a success without an id or an error without JSON", async () => {
    server.use(
      http.post(RESEND_EMAILS_URL, () => HttpResponse.json({ ok: true }))
    );
    await expect(
      new ResendEmailSender({ apiKey: "re_key" }).send(MESSAGE, "k")
    ).rejects.toThrow("Resend answered without a message id");

    server.use(
      http.post(
        RESEND_EMAILS_URL,
        () => new HttpResponse("bad gateway", { status: 400 })
      )
    );
    const error = (await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught)) as EmailSendError;
    expect(error).toBeInstanceOf(EmailSendError);
    expect(error.status).toBe(400);
    expect(error.providerCode).toBeUndefined();
  });

  it("keeps the code of a plain-text rejection by Resend's edge", async () => {
    let calls = 0;
    server.use(
      http.post(RESEND_EMAILS_URL, () => {
        calls += 1;
        return new HttpResponse("error code: 1010", { status: 403 });
      })
    );

    const error = (await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught)) as EmailSendError;

    expect(calls).toBe(1);
    expect(error.status).toBe(403);
    expect(error.providerCode).toBe("edge_1010");
  });

  it("keeps the message of a refusal without a name", async () => {
    let calls = 0;
    server.use(
      http.post(RESEND_EMAILS_URL, () => {
        calls += 1;
        // The body production got from a key limited to another domain.
        return HttpResponse.json(
          {
            statusCode: 403,
            message:
              "This API key is not authorized to send emails from moliveda.dev",
          },
          { status: 403 }
        );
      })
    );

    const error = (await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught)) as EmailSendError;

    expect(calls).toBe(1);
    expect(error.status).toBe(403);
    expect(error.providerCode).toBeUndefined();
    expect(error.providerMessage).toBe(
      "This API key is not authorized to send emails from moliveda.dev"
    );
  });

  it("keeps the name when the message is malformed", async () => {
    server.use(
      http.post(RESEND_EMAILS_URL, () =>
        HttpResponse.json(
          { name: "validation_error", message: 42 },
          { status: 422 }
        )
      )
    );

    const error = (await new ResendEmailSender({ apiKey: "re_key" })
      .send(MESSAGE, "k")
      .catch((caught: unknown) => caught)) as EmailSendError;

    expect(error.providerCode).toBe("validation_error");
    expect(error.providerMessage).toBeUndefined();
  });

  it("gives up after its timeout", async () => {
    server.use(
      http.post(RESEND_EMAILS_URL, async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json({ id: "late" });
      })
    );

    await expect(
      new ResendEmailSender({ apiKey: "re_key", timeoutMs: 20 }).send(
        MESSAGE,
        "k"
      )
    ).rejects.toThrow("Resend could not be reached");
  });
});

describe("sanitizeProviderMessage", () => {
  it("removes addresses and collapses whitespace", () => {
    expect(
      sanitizeProviderMessage(
        "You can only send testing emails to your own email address (owner@example.com).\n  Verify a domain."
      )
    ).toBe(
      "You can only send testing emails to your own email address (<email>). Verify a domain."
    );
  });

  it("cuts long text and drops empty text", () => {
    expect(sanitizeProviderMessage("x".repeat(500))).toHaveLength(
      PROVIDER_MESSAGE_MAX_LENGTH
    );
    expect(sanitizeProviderMessage("  \n ")).toBeUndefined();
    expect(sanitizeProviderMessage(undefined)).toBeUndefined();
  });
});

describe("FakeEmailSender", () => {
  it("keeps messages and replays a repeated key", async () => {
    const sender = new FakeEmailSender();

    const first = await sender.send(MESSAGE, "same");
    const again = await sender.send(MESSAGE, "same");
    await sender.send(MESSAGE, "other");

    expect(first).toMatch(/^fake-/);
    expect(again).toBe(first);
    expect(sender.sent).toHaveLength(2);
  });
});

describe("createEmailSender", () => {
  it("picks the sender for the driver", () => {
    expect(
      createEmailSender({ EMAIL_DRIVER: "fake", RESEND_API_KEY: undefined })
    ).toBeInstanceOf(FakeEmailSender);
    expect(
      createEmailSender({ EMAIL_DRIVER: "resend", RESEND_API_KEY: "re_key" })
    ).toBeInstanceOf(ResendEmailSender);
    expect(
      createEmailSender(
        { EMAIL_DRIVER: "resend", RESEND_API_KEY: "re_key" },
        fetch
      )
    ).toBeInstanceOf(ResendEmailSender);
  });

  it("refuses Resend without a key", () => {
    expect(() =>
      createEmailSender({ EMAIL_DRIVER: "resend", RESEND_API_KEY: undefined })
    ).toThrow("RESEND_API_KEY is required");
  });
});
