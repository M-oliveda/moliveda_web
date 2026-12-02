import { expect, test } from "@playwright/test";

import { LOCALES, PAGES } from "./site";

import type { Page } from "@playwright/test";

// Security headers and the Content Security Policy (MASTERPLAN 4.8, 7): zero
// `securitypolicyviolation` events while loading every page, opening both
// dialogs and sending the form. The local server reports instead of blocking,
// and report-only violations raise the same event.

async function recordViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (text: string) => {
    violations.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (
        window as unknown as { reportViolation(text: string): void }
      ).reportViolation(
        `${event.effectiveDirective} ${event.blockedURI} ${event.sourceFile}:${String(event.lineNumber)}`
      );
    });
  });
  return violations;
}

test("every page loads without a CSP violation", async ({ page }) => {
  const violations = await recordViolations(page);

  for (const locale of LOCALES) {
    for (const { path } of PAGES) {
      await page.goto(`/${locale}${path}`);
      await page.waitForLoadState("networkidle");
    }
  }

  expect(violations).toStrictEqual([]);
});

test("the dialogs and the contact form cause no CSP violation", async ({
  page,
}) => {
  const violations = await recordViolations(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");

  await page.getByRole("link", { name: "Download CV" }).click();
  const resume = page.getByRole("dialog");
  await expect(resume).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Escape");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Contact Me" })
    .click();
  const contact = page.getByRole("dialog", { name: "Say hello" });
  await contact.getByRole("textbox", { name: "Your name" }).fill("Ana");
  await contact
    .getByRole("textbox", { name: "Your email" })
    .fill("ana@example.com");
  await contact
    .getByRole("textbox", { name: "Message" })
    .fill("I would like to talk about a project.");
  await expect(
    contact.locator('input[name="cf-turnstile-response"]')
  ).not.toHaveValue("", { timeout: 15_000 });
  await contact.getByRole("button", { name: "Send" }).click();
  await expect(
    contact.getByRole("heading", { name: "Message sent" })
  ).toBeVisible({
    timeout: 15_000,
  });

  expect(violations).toStrictEqual([]);
});

test("pages carry the security headers", async ({ request }) => {
  const response = await request.get("/en");
  const headers = response.headers();

  expect(headers["content-security-policy-report-only"]).toContain(
    "frame-ancestors 'none'"
  );
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  // Local runs are indexable like production; the deployed non-production
  // environments add X-Robots-Tag (unit tests, scripts/test-gate.sh).
  expect(headers["x-robots-tag"]).toBeUndefined();
  expect(headers["x-powered-by"]).toBeUndefined();

  const pdf = await request.get("/api/v1/resume/en");
  expect(pdf.headers()["x-frame-options"]).toBe("SAMEORIGIN");
});

// Cloudflare Web Analytics runs only in builds that set
// NEXT_PUBLIC_CF_BEACON_TOKEN (production). This build has none, so no page
// may load the beacon or call Cloudflare (unit tests cover the snippet).
// The host is compared on the parsed URL (CodeQL
// js/incomplete-url-substring-sanitization).
const CLOUDFLARE_ANALYTICS_HOST = "cloudflareinsights.com";

function isCloudflareAnalytics(url: string): boolean {
  const { hostname } = new URL(url);
  return (
    hostname === CLOUDFLARE_ANALYTICS_HOST ||
    hostname.endsWith(`.${CLOUDFLARE_ANALYTICS_HOST}`)
  );
}

test("builds without a beacon token load no analytics", async ({ page }) => {
  const analytics: string[] = [];
  page.on("request", (request) => {
    if (isCloudflareAnalytics(request.url())) {
      analytics.push(request.url());
    }
  });

  await page.goto("/en");
  await page.waitForLoadState("networkidle");

  await expect(page.locator("script[data-cf-beacon]")).toHaveCount(0);
  expect(analytics).toStrictEqual([]);
});
