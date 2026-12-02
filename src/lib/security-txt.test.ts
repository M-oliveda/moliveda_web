// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  buildSecurityTxt,
  createSecurityTxtResponse,
  SECURITY_CONTACT,
} from "@/lib/security-txt";

const NOW = new Date("2026-12-01T12:00:00.123Z");

describe("security.txt", () => {
  it("lists the RFC 9116 fields with an expiry in 180 days", () => {
    expect(buildSecurityTxt(NOW, "https://moliveda.dev")).toBe(
      [
        `Contact: ${SECURITY_CONTACT}`,
        "Expires: 2027-05-30T12:00:00Z",
        "Policy: https://github.com/M-oliveda/moliveda_web/blob/main/SECURITY.md",
        "Preferred-Languages: en, es, pt",
        "Canonical: https://moliveda.dev/.well-known/security.txt",
        "",
      ].join("\n")
    );
  });

  it("is served as plain text", async () => {
    const response = createSecurityTxtResponse(NOW, "https://moliveda.dev");

    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8"
    );
    expect(await response.text()).toContain("Contact: https://github.com/");
  });
});
