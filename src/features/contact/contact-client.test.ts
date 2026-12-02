import { describe, expect, it, vi } from "vitest";

import { submitContact } from "@/features/contact/contact-client";
import type { ContactRequest } from "@/features/contact/zod";

const REQUEST: ContactRequest = {
  name: "Ana",
  email: "ana@example.com",
  message: "I would like to talk about a project.",
  locale: "en",
  website: "",
  turnstileToken: "token",
  submissionId: "0b0b5c4e-1f6e-4b8a-9a35-2f9b0c4a1d22",
};

function answering(body: unknown, status = 200): typeof fetch {
  return vi.fn(() =>
    Promise.resolve(
      new Response(typeof body === "string" ? body : JSON.stringify(body), {
        status,
      })
    )
  );
}

describe("submitContact", () => {
  it("posts JSON to the API", async () => {
    const fetchImpl = answering({ status: "sent", id: "re_1" });

    await expect(submitContact(REQUEST, fetchImpl)).resolves.toEqual({
      kind: "sent",
    });
    expect(fetchImpl).toHaveBeenCalledWith("/api/v1/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(REQUEST),
    });
  });

  it.each([
    [
      { status: "invalid", fields: ["email"] },
      { kind: "invalid", fields: ["email"] },
    ],
    [
      { status: "error", code: "rate_limited", retryAfterSeconds: 120 },
      { kind: "rateLimited", retryAfterSeconds: 120 },
    ],
    [
      { status: "error", code: "rate_limited" },
      { kind: "rateLimited", retryAfterSeconds: 600 },
    ],
    [{ status: "error", code: "turnstile_failed" }, { kind: "verification" }],
    [{ status: "error", code: "send_failed" }, { kind: "unavailable" }],
    [
      { status: "error", code: "turnstile_unavailable" },
      { kind: "unavailable" },
    ],
    [{ status: "error", code: "forbidden_origin" }, { kind: "unavailable" }],
    [
      { status: "error", code: "unsupported_media_type" },
      { kind: "unavailable" },
    ],
    [{ status: "error", code: "payload_too_large" }, { kind: "unavailable" }],
    [{ status: "error", code: "invalid_json" }, { kind: "unavailable" }],
    [{ unexpected: true }, { kind: "unavailable" }],
    ["<html>Bad gateway</html>", { kind: "unavailable" }],
  ])("maps %j", async (body, result) => {
    await expect(submitContact(REQUEST, answering(body, 400))).resolves.toEqual(
      result
    );
  });

  it("reports a network failure", async () => {
    const offline = vi.fn(() => Promise.reject(new TypeError("offline")));

    await expect(submitContact(REQUEST, offline)).resolves.toEqual({
      kind: "network",
    });
  });

  it("uses the global fetch by default", async () => {
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ status: "sent", id: "x" }));

    await expect(submitContact(REQUEST)).resolves.toEqual({ kind: "sent" });
    expect(spy).toHaveBeenCalledOnce();
  });
});
