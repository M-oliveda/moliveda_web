import { expect, test } from "@playwright/test";

import { LOCALES, PAGES } from "./site";

// SEO (MASTERPLAN 4.9): canonical, reciprocal hreflang, Open Graph image,
// sitemap, robots, JSON-LD and security.txt on the production build.

const TAGS = { en: "en", es: "es", pt: "pt-BR", fr: "fr" } as const;

test("each page has a canonical URL and reciprocal hreflang links", async ({
  page,
}) => {
  for (const { path } of PAGES) {
    const sets: string[] = [];
    for (const locale of LOCALES) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`/${locale}${path}$`)
      );
      const alternates = await page
        .locator('link[rel="alternate"][hreflang]')
        .evaluateAll((links) =>
          links
            .map(
              (link) =>
                `${link.getAttribute("hreflang") ?? ""}=${new URL(link.getAttribute("href") ?? "").pathname}`
            )
            .sort()
        );
      expect(alternates).toContain(`${TAGS[locale]}=/${locale}${path}`);
      expect(alternates).toContain(`x-default=/en${path}`);
      sets.push(alternates.join(","));
    }
    expect(new Set(sets).size, path).toBe(1);
  }
});

test("the Open Graph image is a PNG with translated alt text", async ({
  page,
  request,
}) => {
  await page.goto("/fr");
  const image = page.locator('meta[property="og:image"]');
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
    "content",
    "Mauricio Oliveda, développeur de logiciels professionnel"
  );
  const url = new URL((await image.getAttribute("content")) ?? "");

  const response = await request.get(url.pathname);

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("the About page carries ProfilePage structured data", async ({ page }) => {
  await page.goto("/en");

  const json = await page
    .locator('script[type="application/ld+json"]')
    .textContent();

  expect(JSON.parse(json ?? "{}")).toMatchObject({
    "@type": "ProfilePage",
    mainEntity: { "@type": "Person", name: "Mauricio Oliveda" },
  });
});

test("sitemap, robots and security.txt", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<url>/g)).toHaveLength(20);
  expect(sitemap).toContain('hreflang="pt-BR"');

  // Local runs follow production; staging and the others disallow all.
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Sitemap: ");

  const security = await request.get("/.well-known/security.txt");
  expect(security.status()).toBe(200);
  expect(await security.text()).toMatch(
    /^Contact: https:\/\/github\.com\/M-oliveda\/moliveda_web\/security\/advisories\/new\nExpires: /
  );
});
