// @vitest-environment node
import { describe, expect, it } from "vitest";

import { GET, generateStaticParams } from "@/app/api/v1/resume/[locale]/route";

function context(locale: string): RouteContext<"/api/v1/resume/[locale]"> {
  return { params: Promise.resolve({ locale }) };
}

describe("GET /api/v1/resume/[locale]", () => {
  it("prerenders one PDF per locale", () => {
    expect(generateStaticParams()).toEqual([
      { locale: "en" },
      { locale: "es" },
      { locale: "pt" },
      { locale: "fr" },
    ]);
  });

  it("answers the PDF of the locale", async () => {
    const response = await GET(
      new Request("http://localhost/api/v1/resume/en"),
      context("en")
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    const body = new Uint8Array(await response.arrayBuffer());
    expect(Buffer.from(body.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    expect(response.headers.get("Content-Length")).toBe(
      String(body.byteLength)
    );
  });

  it("answers 404 for an unknown locale", async () => {
    await expect(
      GET(new Request("http://localhost/api/v1/resume/de"), context("de"))
    ).rejects.toThrow();
  });
});
