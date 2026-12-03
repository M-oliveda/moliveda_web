// @vitest-environment node
import { describe, expect, it } from "vitest";

import { loadOgFonts } from "@/lib/fonts/og-fonts";

describe("loadOgFonts", () => {
  it("reads the three WOFF weights", async () => {
    const fonts = await loadOgFonts();

    expect(fonts.map((font) => font.weight)).toEqual([400, 500, 700]);
    for (const font of fonts) {
      // WOFF signature.
      expect(font.data.subarray(0, 4).toString("latin1")).toBe("wOFF");
    }
  });
});
