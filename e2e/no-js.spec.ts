import { expect, test } from "@playwright/test";

import { LOCALES, PAGES } from "./site";

// Content stays visible and navigable without JavaScript (MASTERPLAN 4.2).
test.use({ javaScriptEnabled: false });

for (const locale of LOCALES) {
  for (const { path } of PAGES) {
    const url = `/${locale}${path}`;

    test(`${url} renders its content without JavaScript`, async ({ page }) => {
      await page.goto(url);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("main")).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: /./ }).first()
      ).toBeAttached();
    });
  }
}

test("the language links work without JavaScript", async ({ page }) => {
  await page.goto("/en/skills");

  await page.getByRole("link", { name: "PT Português" }).click();

  await expect(page).toHaveURL(/\/pt\/skills$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});

test("the resume and contact buttons are links without JavaScript", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");

  await expect(
    page.getByRole("link", { name: "Download CV" }).first()
  ).toHaveAttribute("href", "/api/v1/resume/en");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Contact Me" })
  ).toHaveAttribute("href", /linkedin\.com/);
});
