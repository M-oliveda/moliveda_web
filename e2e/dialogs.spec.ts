import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { AXE_TAGS, waitForAnimations } from "./site";

// The resume and contact dialogs (MASTERPLAN section 7): open, use, close,
// focus return, and axe on the open dialog. The contact form runs with the
// fake email driver and Cloudflare's always-pass Turnstile test keys, so the
// widget and the server check reach Cloudflare.

test.describe("resume dialog", () => {
  test("previews the PDF of the locale and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/es");
    const trigger = page.getByRole("link", { name: "Descargar CV" });

    await trigger.click();

    const dialog = page.getByRole("dialog", {
      name: "Mauricio_Oliveda_Resume_es.pdf",
    });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByLabel("Vista previa del currículum")
    ).toHaveAttribute("data", "/api/v1/resume/es");
    await expect(
      dialog
        .getByRole("list", { name: "También disponible en:" })
        .getByRole("link", { name: "English" })
    ).toHaveAttribute("href", "/api/v1/resume/en");
    // Close a fully open dialog: on WebKit, Escape during the opening
    // animation can leave the closing animation unfinished.
    await waitForAnimations(dialog);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("has no axe violations", async ({ page, browserName }) => {
    test.skip(
      browserName === "firefox",
      "Firefox's content process crashes when axe runs next to its built-in PDF viewer; Chromium and WebKit cover this check."
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/es");
    await page.getByRole("link", { name: "Descargar CV" }).click();

    const dialog = page.getByRole("dialog", {
      name: "Mauricio_Oliveda_Resume_es.pdf",
    });
    await expect(dialog).toBeVisible();
    await page.waitForLoadState("networkidle");
    await waitForAnimations(dialog);
    const results = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(AXE_TAGS)
      .analyze();
    expect(results.violations).toStrictEqual([]);
  });

  test("serves a PDF for every locale", async ({ request }) => {
    for (const locale of ["en", "es", "pt", "fr"]) {
      const response = await request.get(`/api/v1/resume/${locale}`);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("application/pdf");
      expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
    }
    expect((await request.get("/api/v1/resume/de")).status()).toBe(404);
  });
});

test.describe("contact dialog", () => {
  test("has no axe violations", async ({ page, browserName }) => {
    test.skip(
      browserName === "firefox",
      "Firefox's content process crashes when axe runs next to the Turnstile widget; Chromium and WebKit cover this check."
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Contact Me" })
      .click();

    const dialog = page.getByRole("dialog", { name: "Say hello" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("maurioliveda@gmail.com")).toBeVisible();
    // Wait for the Turnstile test widget to solve itself before axe runs.
    await expect(
      dialog.locator('input[name="cf-turnstile-response"]')
    ).not.toHaveValue("", { timeout: 15_000 });
    await waitForAnimations(dialog);
    const results = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      // The Turnstile iframe is Cloudflare's; its content is not ours to fix.
      .exclude('[role="dialog"] iframe')
      .withTags(AXE_TAGS)
      .analyze();
    expect(results.violations).toStrictEqual([]);
  });

  test("sends a message with the fake driver", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    const trigger = page
      .getByRole("banner")
      .getByRole("link", { name: "Contact Me" });

    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "Say hello" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Send" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "Check the highlighted fields."
    );
    await expect(
      dialog.getByRole("textbox", { name: "Your name" })
    ).toBeFocused();

    await dialog.getByRole("textbox", { name: "Your name" }).fill("Ana");
    await dialog
      .getByRole("textbox", { name: "Your email" })
      .fill("ana@example.com");
    await dialog
      .getByRole("textbox", { name: "Message" })
      .fill("I would like to talk about a project.");
    // The always-pass test widget solves itself; wait for its token.
    await expect(
      dialog.locator('input[name="cf-turnstile-response"]')
    ).not.toHaveValue("", { timeout: 15_000 });
    await dialog.getByRole("button", { name: "Send" }).click();

    await expect(
      dialog.getByRole("heading", { name: "Message sent" })
    ).toBeFocused({ timeout: 15_000 });

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the API refuses another origin and a wrong content type", async ({
    request,
  }) => {
    const other = await request.post("/api/v1/contact", {
      headers: { origin: "https://evil.test" },
      data: {},
    });
    expect(other.status()).toBe(403);

    const form = await request.post("/api/v1/contact", {
      headers: { "content-type": "text/plain" },
      data: "hello",
    });
    expect(form.status()).toBe(415);
  });
});
