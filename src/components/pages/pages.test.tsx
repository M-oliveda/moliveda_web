import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AboutPage } from "@/components/pages/about-page";
import { EducationPage } from "@/components/pages/education-page";
import { ExperiencePage } from "@/components/pages/experience-page";
import { SkillsPage } from "@/components/pages/skills-page";
import { renderWithIntl } from "@/test/intl";

import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/en",
}));

describe.each([
  ["About", AboutPage, "Professional Software Developer"],
  ["Experience", ExperiencePage, "Experience"],
  ["Education", EducationPage, "Education"],
  ["Skills", SkillsPage, "Skills"],
])("%s page", (_name, Page, heading) => {
  it("has exactly one level-one heading", async () => {
    await renderWithIntl(<Page />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      heading
    );
  });

  it("shows the placeholder until the content arrives", async () => {
    await renderWithIntl(<Page />);

    expect(screen.getByText("Content coming soon")).toBeInTheDocument();
  });
});

describe("About page", () => {
  it("links to the experience page and shows the profile on mobile", async () => {
    await renderWithIntl(<AboutPage />, "es");

    expect(
      screen.getByRole("link", { name: "Ver experiencia" })
    ).toHaveAttribute("href", "/es/experience");
    expect(
      screen.getByRole("heading", { level: 2, name: "Sobre mí" })
    ).toBeInTheDocument();
    expect(screen.getByText("Mauricio Oliveda")).toBeInTheDocument();
  });
});

describe("Experience page", () => {
  it("leads to the contact section of the skills page", async () => {
    await renderWithIntl(<ExperiencePage />);

    expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute(
      "href",
      "/en/skills#contact"
    );
  });
});

describe("Skills page", () => {
  it("has the contact section the experience page links to", async () => {
    await renderWithIntl(<SkillsPage />);

    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Let's build something good",
    });
    expect(heading.closest("section")).toHaveAttribute("id", "contact");
    expect(screen.getByText("Available for new projects")).toBeInTheDocument();
  });
});
