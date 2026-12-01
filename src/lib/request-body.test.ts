// @vitest-environment node
import { describe, expect, it } from "vitest";

import { PayloadTooLargeError, readBodyWithLimit } from "@/lib/request-body";

function streamRequest(chunks: readonly string[]): Request {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Request("http://localhost/", {
    method: "POST",
    body,
    duplex: "half",
  } as RequestInit);
}

describe("readBodyWithLimit", () => {
  it("reads a body within the limit, counting bytes", async () => {
    const request = new Request("http://localhost/", {
      method: "POST",
      body: "héllo",
    });

    await expect(readBodyWithLimit(request, 6)).resolves.toBe("héllo");
  });

  it("refuses a declared length above the limit before reading", async () => {
    const request = new Request("http://localhost/", {
      method: "POST",
      body: "x",
      headers: { "content-length": "100" },
    });

    await expect(readBodyWithLimit(request, 10)).rejects.toBeInstanceOf(
      PayloadTooLargeError
    );
  });

  it("stops a streamed body as soon as it passes the limit", async () => {
    await expect(
      readBodyWithLimit(streamRequest(["12345", "67890", "x"]), 10)
    ).rejects.toThrow("Request body larger than 10 bytes");
  });

  it("reads a request without a body as empty", async () => {
    await expect(
      readBodyWithLimit(new Request("http://localhost/"), 10)
    ).resolves.toBe("");
  });
});
