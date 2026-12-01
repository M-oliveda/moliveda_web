// @vitest-environment node
import { describe, expect, it } from "vitest";

import { loadOgTexts } from "@/i18n/og-texts";

describe("loadOgTexts", () => {
  it("translates the card", async () => {
    await expect(loadOgTexts("fr", "https://moliveda.dev")).resolves.toEqual({
      alt: "Mauricio Oliveda, développeur de logiciels professionnel",
      name: "Mauricio Oliveda",
      title: expect.any(String) as unknown,
      badge: expect.any(String) as unknown,
      site: "moliveda.dev",
      locales: "EN · ES · PT · FR",
    });
  });
});
