import { describe, expect, it } from "vitest";

import { getClientIp, UNKNOWN_CLIENT_IP } from "@/lib/client-ip";

const HEADERS = new Headers({
  "cf-connecting-ip": "203.0.113.7",
  "x-real-ip": "198.51.100.4",
  "x-forwarded-for": "192.0.2.1, 198.51.100.4",
});

describe("getClientIp", () => {
  it("trusts CF-Connecting-IP in production only", () => {
    expect(getClientIp(HEADERS, "production")).toBe("203.0.113.7");
  });

  it("uses the gate's X-Real-IP elsewhere, never X-Forwarded-For", () => {
    expect(getClientIp(HEADERS, "staging")).toBe("198.51.100.4");
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "192.0.2.1" }), "local")
    ).toBe(UNKNOWN_CLIENT_IP);
  });

  it("treats a blank header as unknown", () => {
    expect(
      getClientIp(new Headers({ "cf-connecting-ip": " " }), "production")
    ).toBe(UNKNOWN_CLIENT_IP);
  });
});
