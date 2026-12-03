import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PageHeader } from "@/components/layout/page-header";
import {
  GITHUB_URL,
  LINKEDIN_URL,
  PROFILE_AVATAR,
  SOURCE_CODE_URL,
} from "@/components/layout/site-links";
import { SiteShell } from "@/components/layout/site-shell";
import { renderWithIntl } from "@/test/intl";

import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/en/skills",
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }),
}));

describe("SiteShell", () => {
  it("renders the skip link first and a single main landmark", async () => {
    await renderWithIntl(
      <SiteShell year={2026}>
        <p>Page body</p>
      </SiteShell>
    );

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAccessibleName("Skip to main content");
    expect(links[0]).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    expect(screen.getByRole("main")).toHaveTextContent("Page body");
  });

  it("shows the profile, the navigation and the theme toggle", async () => {
    await renderWithIntl(
      <SiteShell year={2026}>
        <p>Body</p>
      </SiteShell>
    );

    expect(screen.getAllByText("Mauricio Oliveda").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Professional Software Developer")
    ).toBeInTheDocument();
    expect(screen.getByText("Uruguaiana, Brazil")).toBeInTheDocument();
    const github = screen.getByRole("link", { name: "GitHub" });
    const linkedin = screen.getByRole("link", { name: "LinkedIn" });
    expect(github).toHaveAttribute("href", GITHUB_URL);
    expect(linkedin).toHaveAttribute("href", LINKEDIN_URL);
    // The brand marks are decorative; the links keep their names.
    expect(github.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(linkedin.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    // Desktop top bar and mobile bottom bar; CSS shows one per breakpoint.
    expect(screen.getAllByRole("navigation", { name: "Main" })).toHaveLength(2);
    expect(
      screen.getByRole("navigation", { name: "Language" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Switch between light and dark theme",
      })
    ).toBeInTheDocument();
  });

  it("shows the pre-sized profile photo with its alt text", async () => {
    const { container } = await renderWithIntl(
      <SiteShell year={2026}>
        <p>Body</p>
      </SiteShell>
    );

    const photo = screen.getByRole("img", {
      name: "Photo of Mauricio Oliveda",
    });
    expect(photo).toHaveAttribute("src", PROFILE_AVATAR.src);
    expect(photo).toHaveAttribute("srcset", PROFILE_AVATAR.srcSet);
    // The image optimizer re-fetches its source without the request's
    // headers, so the production origin guard refuses it (D34).
    expect(container.innerHTML).not.toContain("/_next/image");
    // The header avatar shows the initials until the photo loads (and
    // without JavaScript); jsdom never loads images.
    expect(screen.getByText("MO")).toBeInTheDocument();
  });

  it("shows the copyright year and the source code link", async () => {
    await renderWithIntl(
      <SiteShell year={2031}>
        <p>Body</p>
      </SiteShell>
    );

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("© 2031 Mauricio Oliveda");
    const source = within(footer).getByRole("link", {
      name: "Source code (AGPL-3.0)",
    });
    expect(source).toHaveAttribute("href", SOURCE_CODE_URL);
    expect(source.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(
      within(footer).getByRole("link", { name: "Privacy notice" })
    ).toHaveAttribute("href", "/en/privacy");
  });
});

describe("PageHeader", () => {
  it("renders the eyebrow, the page heading and the intro", async () => {
    await renderWithIntl(
      <PageHeader
        eyebrow="Career progression"
        title="Experience"
        intro="Intro text"
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Experience" })
    ).toBeInTheDocument();
    expect(screen.getByText("Career progression")).toBeInTheDocument();
    expect(screen.getByText("Intro text")).toBeInTheDocument();
  });

  it("leaves out a missing intro", async () => {
    const { container } = await renderWithIntl(
      <PageHeader
        eyebrow="E"
        title="T"
      />
    );

    expect(container.querySelector("header")?.children).toHaveLength(2);
  });
});
