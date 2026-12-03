import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { LOCALE_FLAGS } from "@/components/layout/locale-flags";
import { MainNav } from "@/components/layout/main-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { LOCALES } from "@/i18n/routing";
import { renderWithIntl } from "@/test/intl";

import type * as NextNavigation from "next/navigation";

// The browser path is the boundary next-intl's navigation reads.
const { browserPath } = vi.hoisted(() => ({ browserPath: { current: "/en" } }));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => browserPath.current,
}));

beforeEach(() => {
  browserPath.current = "/en";
});

describe.each([
  ["MainNav", MainNav],
  ["MobileNav", MobileNav],
])("%s", (_name, Nav) => {
  it("links every page in the current locale", async () => {
    browserPath.current = "/pt";
    await renderWithIntl(<Nav />, "pt");

    const nav = screen.getByRole("navigation", { name: "Principal" });
    const hrefs = within(nav)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toStrictEqual([
      "/pt",
      "/pt/experience",
      "/pt/education",
      "/pt/skills",
    ]);
  });

  it("marks only the current page", async () => {
    browserPath.current = "/en/education";
    await renderWithIntl(<Nav />);

    expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName(
      "Education"
    );
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute(
      "aria-current"
    );
  });
});

describe("LanguageSwitcher", () => {
  it("links the current page in every locale", async () => {
    browserPath.current = "/es/experience";
    await renderWithIntl(<LanguageSwitcher />, "es");

    const nav = screen.getByRole("navigation", { name: "Idioma" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toStrictEqual([
      "/en/experience",
      "/es/experience",
      "/pt/experience",
      "/fr/experience",
    ]);
    expect(links.map((link) => link.getAttribute("hreflang"))).toStrictEqual([
      "en",
      "es",
      "pt-BR",
      "fr",
    ]);
  });

  it("names each link with its visible code and marks the active one", async () => {
    await renderWithIntl(<LanguageSwitcher />);

    const active = screen.getByRole("link", { current: true });
    expect(active).toHaveAccessibleName("EN English");
    expect(active).toHaveTextContent("en");
    expect(
      screen.getByRole("link", { name: "FR Français" })
    ).not.toHaveAttribute("aria-current");
  });

  it("puts a decorative flag before each code", async () => {
    await renderWithIntl(<LanguageSwitcher />);

    const nav = screen.getByRole("navigation", { name: "Language" });
    const flags = within(nav)
      .getAllByRole("link")
      .map((link) => link.querySelector("span"));
    expect(flags.map((flag) => flag?.style.backgroundImage)).toStrictEqual(
      LOCALES.map((locale) => `url("${LOCALE_FLAGS[locale]}")`)
    );
    expect(new Set(Object.values(LOCALE_FLAGS)).size).toBe(4);
    for (const flag of flags) {
      expect(flag).toHaveAttribute("aria-hidden", "true");
    }
  });
});
