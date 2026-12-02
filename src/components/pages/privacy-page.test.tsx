import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SOURCE_CODE_URL } from "@/components/layout/site-links";
import { PrivacyPage } from "@/components/pages/privacy-page";
import { LOCALES } from "@/i18n/routing";
import { renderWithIntl } from "@/test/intl";

import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/en/privacy",
}));

describe("PrivacyPage", () => {
  it("has one heading level 1 and links each section", async () => {
    await renderWithIntl(<PrivacyPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy notice" })
    ).toBeInTheDocument();
    expect(screen.getByText("Last updated: December 2026")).toBeVisible();
    const toc = screen.getByRole("navigation", { name: "On this page" });
    for (const link of within(toc).getAllByRole("link")) {
      const target = link.getAttribute("href")!.slice(1);
      expect(document.getElementById(target)).toHaveAccessibleName(
        link.textContent
      );
    }
  });

  it("states the retention, providers, rights and storage", async () => {
    await renderWithIntl(<PrivacyPage />);

    expect(screen.getByText(/at most 6 months/)).toBeInTheDocument();
    for (const provider of ["Resend", "Cloudflare", "Google Cloud"]) {
      expect(
        screen.getByRole("heading", { level: 3, name: provider })
      ).toBeInTheDocument();
    }
    expect(screen.getByText("withdrawal of consent")).toBeInTheDocument();
    const table = screen.getByRole("table", {
      name: "Cookies and storage used by this website",
    });
    expect(
      within(table).getByRole("rowheader", { name: "NEXT_LOCALE" })
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("rowheader", { name: "Cloudflare Turnstile" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View the source code" })
    ).toHaveAttribute("href", SOURCE_CODE_URL);
  });

  it("never puts the email address in the HTML", async () => {
    const { container } = await renderWithIntl(<PrivacyPage />);

    expect(container.innerHTML).not.toContain("maurioliveda@gmail.com");
  });

  it("copies the email on request", async () => {
    const user = userEvent.setup();
    await renderWithIntl(<PrivacyPage />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    await user.click(screen.getAllByRole("button", { name: "Copy email" })[0]!);

    expect(writeText).toHaveBeenCalledWith("maurioliveda@gmail.com");
  });

  it.each(LOCALES)("renders in %s", async (locale) => {
    await renderWithIntl(<PrivacyPage />, locale);

    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
  });
});
