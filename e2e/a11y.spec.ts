import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import {
  AXE_TAGS,
  contrastRatio,
  DESKTOP_MIN_WIDTH,
  LOCALES,
  PAGES,
  THEMES,
} from "./site";

import type { Page } from "@playwright/test";

// Accessibility suite (MASTERPLAN section 7, WCAG 2.2 AA).

async function openPage(
  page: Page,
  url: string,
  theme: (typeof THEMES)[number]
): Promise<void> {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(url);
  await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
}

for (const theme of THEMES) {
  for (const locale of LOCALES) {
    for (const { name, path } of PAGES) {
      const url = `/${locale}${path}`;

      test(`${url} (${theme}) has no axe violations and a sound outline`, async ({
        page,
      }) => {
        await openPage(page, url, theme);

        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .analyze();
        expect(results.violations, name).toStrictEqual([]);

        await expect(page.getByRole("main")).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        const levels = await page
          .getByRole("heading")
          .evaluateAll((headings) =>
            headings.map((heading) => Number(heading.tagName.slice(1)))
          );
        levels.forEach((level, index) => {
          const previous = levels[index - 1] ?? 0;
          expect(
            level - previous,
            `heading levels ${levels.join(",")}`
          ).toBeLessThanOrEqual(1);
        });
      });
    }
  }
}

test("the skip link is the first tab stop and moves focus to main", async ({
  page,
}) => {
  await page.goto("/en/experience");

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

for (const theme of THEMES) {
  test(`keyboard walk (${theme}): every stop shows a 3:1 ring and stays clear of the bars`, async ({
    page,
  }) => {
    await openPage(page, "/en/skills", theme);
    const desktop = (page.viewportSize()?.width ?? 0) >= DESKTOP_MIN_WIDTH;

    const pageColor = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor
    );
    const ringColor = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--color-ring)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(contrastRatio(ringColor, pageColor)).toBeGreaterThanOrEqual(3);

    const seen = new Set<string>();
    for (let stop = 0; stop < 40; stop += 1) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(async () => {
        const element = document.activeElement;
        if (!(element instanceof HTMLElement) || element === document.body) {
          return null;
        }
        // `transition-all` animates the ring in; measure the settled style.
        await Promise.all(
          element.getAnimations().map(async (animation) => animation.finished)
        );
        const rect = element.getBoundingClientRect();
        const header = document.querySelector("header.sticky");
        const bottomNav = document.querySelector("nav.fixed");
        const style = getComputedStyle(element);
        return {
          key: `${element.tagName}:${element.textContent}:${element.getAttribute("href") ?? ""}:${element.getAttribute("aria-label") ?? ""}`,
          label: element.getAttribute("aria-label") ?? element.textContent,
          boxShadow: style.boxShadow,
          visible: rect.width > 0 && rect.height > 0,
          top: rect.top,
          bottom: rect.bottom,
          inBars:
            (header?.contains(element) ?? false) ||
            (bottomNav?.contains(element) ?? false),
          headerBottom: header?.getBoundingClientRect().bottom ?? 0,
          navTop:
            bottomNav !== null && getComputedStyle(bottomNav).display !== "none"
              ? bottomNav.getBoundingClientRect().top
              : window.innerHeight,
        };
      });
      if (focused === null || seen.has(focused.key)) {
        break;
      }
      seen.add(focused.key);

      expect(focused.visible, `${focused.label} is visible`).toBe(true);
      expect(focused.boxShadow, `${focused.label} draws a ring`).toContain(
        ringColor
      );
      if (!focused.inBars && focused.label !== "Skip to main content") {
        expect(
          focused.top,
          `${focused.label} below the top bar`
        ).toBeGreaterThanOrEqual(focused.headerBottom - 1);
        expect(
          focused.bottom,
          `${focused.label} above the bottom bar`
        ).toBeLessThanOrEqual(focused.navTop + 1);
      }
    }

    // Skip link, header controls, page links, footer: never an empty walk.
    expect(seen.size).toBeGreaterThan(desktop ? 10 : 8);
  });
}

test("pages stay usable with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toStrictEqual([]);
});

// Reflow (WCAG 1.4.10) at the widths of AGENTS.md "Phase guardrails".
for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test(`no page scrolls sideways at ${String(width)}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const locale of LOCALES) {
      for (const { path } of PAGES) {
        await page.goto(`/${locale}${path}`);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `/${locale}${path}`).toBeLessThanOrEqual(0);
      }
    }
  });
}
