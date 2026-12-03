import { expect, test } from "@playwright/test";

import { LOCALES, PAGES, THEMES } from "./site";

// Visual snapshots (MASTERPLAN section 7): every page × locale × theme at 390
// and 1440 px. Baselines come from the `e2e` container and change only in a
// reviewed PR (`docker compose --profile e2e run --rm e2e --project=chromium
// --update-snapshots`).
const WIDTHS = [390, 1440] as const;

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    for (const locale of LOCALES) {
      for (const { name, path } of PAGES) {
        test(`${locale} ${name} ${theme} ${String(width)}px`, async ({
          page,
          browserName,
          isMobile,
        }) => {
          test.skip(
            browserName !== "chromium" || isMobile,
            "One baseline set, taken in desktop Chromium at fixed widths."
          );
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({
            colorScheme: theme,
            reducedMotion: "reduce",
          });
          await page.goto(`/${locale}${path}`);
          await page.evaluate(() => document.fonts.ready);

          await expect(page).toHaveScreenshot(
            `${locale}-${name}-${theme}-${String(width)}.png`,
            // Small enough that one changed line of text fails; anti-aliasing
            // noise between runs stays far below it.
            { fullPage: true, maxDiffPixelRatio: 0.001 }
          );
        });
      }
    }
  }
}
