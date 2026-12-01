import { expect, test } from "@playwright/test";

import { DESKTOP_MIN_WIDTH } from "./site";

// Shell behavior: navigation, language, theme, 404 (MASTERPLAN 4.2, Phase 4).

test("the top bar navigates and marks the current page", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < DESKTOP_MIN_WIDTH,
    "The top bar navigation shows from the lg breakpoint; mobile is tested below."
  );
  await page.goto("/en");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Experience" })
    .click();

  await expect(page).toHaveURL(/\/en\/experience$/);
  await expect(
    page.getByRole("banner").locator("a[aria-current='page']")
  ).toHaveText("Experience");
});

test("the bottom bar navigates on small screens", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) >= DESKTOP_MIN_WIDTH,
    "The bottom navigation is hidden from the lg breakpoint."
  );
  await page.goto("/en");

  const bottomNav = page.getByRole("navigation", { name: "Main" });
  await expect(bottomNav).toBeVisible();
  await bottomNav.getByRole("link", { name: "Skills" }).click();

  await expect(page).toHaveURL(/\/en\/skills$/);
  await expect(bottomNav.locator("a[aria-current='page']")).toHaveText(
    "Skills"
  );
});

test("the language switcher keeps the page and remembers the choice", async ({
  page,
}) => {
  await page.goto("/en/education");

  await page.getByRole("link", { name: "ES Español" }).click();

  await expect(page).toHaveURL(/\/es\/education$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("link", { name: "ES Español" })).toHaveAttribute(
    "aria-current",
    "true"
  );

  await page.goto("/");
  await expect(page).toHaveURL(/\/es$/);
});

test("the theme toggle switches and persists the theme", async ({
  browser,
}) => {
  const context = await browser.newContext({ colorScheme: "light" });
  const page = await context.newPage();
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/\blight\b/);

  await page
    .getByRole("button", { name: "Switch between light and dark theme" })
    .click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await context.close();
});

test("the experience call to action leads to the contact section", async ({
  page,
}) => {
  await page.goto("/en/experience");

  await page.getByRole("link", { name: "Get in touch" }).click();

  await expect(page).toHaveURL(/\/en\/skills#contact$/);
  await expect(
    page.getByRole("heading", { name: "Let's build something good" })
  ).toBeInViewport();
});

test("an unknown page inside a locale shows the localized 404 in the shell", async ({
  page,
}) => {
  const response = await page.goto("/fr/introuvable");

  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "FR Français" })).toBeVisible();
});
