// Pages, locales and checks shared by the specs (MASTERPLAN section 7).

import type { Locator } from "@playwright/test";

export const LOCALES = ["en", "es", "pt", "fr"] as const;

export const PAGES = [
  { name: "about", path: "" },
  { name: "experience", path: "/experience" },
  { name: "education", path: "/education" },
  { name: "skills", path: "/skills" },
  { name: "privacy", path: "/privacy" },
] as const;

export const THEMES = ["light", "dark"] as const;

/** WCAG 2.0 to 2.2 A/AA plus best practices. */
export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

/**
 * Resolves once every finite animation inside the element has finished, so
 * axe measures the final colors and not a frame of a fade or zoom. Endless
 * ones (the skeleton's pulse) never finish and are skipped.
 */
export async function waitForAnimations(locator: Locator): Promise<void> {
  await locator.evaluate((element) =>
    Promise.all(
      element
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    )
  );
}

/** Below this width the shell uses the top bar and the bottom navigation. */
export const DESKTOP_MIN_WIDTH = 1024;

/** WCAG relative luminance contrast of two `rgb()`/`rgba()` colors. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (color: string): number => {
    const [r = 0, g = 0, bl = 0] = (color.match(/[\d.]+/g) ?? [])
      .slice(0, 3)
      .map((value) => {
        const channel = Number(value) / 255;
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}
