import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    expect(screen.getByText("Ingeniería Full Stack")).toBeInTheDocument();
  });

  it("shows the summary and the key skills", async () => {
    await renderWithIntl(<AboutPage />);

    expect(
      screen.getByText(/^Full-stack developer working with TypeScript/)
    ).toBeInTheDocument();
    const skills = screen.getByRole("list", { name: "Key skills" });
    expect(within(skills).getAllByRole("listitem")).toHaveLength(7);
    expect(within(skills).getByText("FastAPI and Flask")).toBeInTheDocument();
  });
});

describe("Experience page", () => {
  it("lists the roles in the order of the resume", async () => {
    await renderWithIntl(<ExperiencePage />);

    const roles = screen.getAllByRole("heading", {
      level: 2,
      name: "Full-stack Developer",
    });
    expect(roles).toHaveLength(2);
    expect(screen.getByText("SmartUp")).toBeInTheDocument();
    expect(screen.getByText("Nov 2024 – Apr 2026")).toBeInTheDocument();
    expect(screen.getByText("Jun 2024 – Present")).toBeInTheDocument();
    expect(
      screen.getAllByRole("list", { name: "Technologies" })[0]
    ).toHaveTextContent("LLM APIs");
  });

  it("leads to the contact section of the skills page", async () => {
    await renderWithIntl(<ExperiencePage />);

    expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute(
      "href",
      "/en/skills#contact"
    );
  });
});

describe("Education page", () => {
  it("shows each program with its status and dates", async () => {
    await renderWithIntl(<EducationPage />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "University Technician in Management Informatics",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Original title: Tecnicatura Universitaria en Informática de Gestión"
      )
    ).toHaveAttribute("lang", "es");
    expect(
      screen.getByText("Feb 2024 – Expected Jul 2027")
    ).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
  });

  it("does not repeat the original title when it is the same", async () => {
    await renderWithIntl(<EducationPage />, "es");

    expect(screen.queryByText(/^Título original/)).not.toBeInTheDocument();
  });

  it("shows the academic scope open, and lets it be collapsed", async () => {
    const user = userEvent.setup();
    await renderWithIntl(<EducationPage />);

    const toggle = screen.getByRole("button", {
      name: "Academic scope and focus areas",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/^Databases: data models/)).toBeVisible();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("links to the institution's official website only when it has one", async () => {
    await renderWithIntl(<EducationPage />);

    const institutions = screen.getByRole("region", {
      name: "Institutions and providers",
    });
    const links = within(institutions).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://www.fich.unl.edu.ar/");
    expect(links[0]).toHaveAccessibleName(
      "Official website: Universidad Nacional del Litoral"
    );
    expect(
      within(institutions).getByText("Jala University & Jalasoft")
    ).toBeInTheDocument();
  });

  it("shows the active independent studies", async () => {
    await renderWithIntl(<EducationPage />);

    const studies = screen.getByRole("region", {
      name: "Active independent studies",
    });
    expect(within(studies).getByText("French")).toBeInTheDocument();
    expect(within(studies).getByText("Beginner")).toBeInTheDocument();
    expect(within(studies).getByText("Ongoing")).toBeInTheDocument();
  });
});

describe("Skills page", () => {
  it("shows every group under the default tab, with levels as words", async () => {
    await renderWithIntl(<SkillsPage />);

    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    for (const group of [
      "Programming languages",
      "Frontend",
      "Backend and databases",
      "DevOps and tooling",
    ]) {
      expect(
        screen.getByRole("heading", { level: 2, name: group })
      ).toBeInTheDocument();
    }
    expect(screen.queryByText("PHP")).not.toBeInTheDocument();
    expect(screen.getAllByText("Advanced").length).toBeGreaterThan(20);
  });

  it("shows one group when its tab is chosen", async () => {
    const user = userEvent.setup();
    await renderWithIntl(<SkillsPage />);

    await user.click(screen.getByRole("tab", { name: "Frontend" }));

    const panel = screen.getByRole("tabpanel");
    expect(
      within(panel).getByRole("list", { name: "Frontend" })
    ).toHaveTextContent("React Native");
    expect(within(panel).queryByText("Docker")).not.toBeInTheDocument();
  });

  it("shows the spoken languages with their levels", async () => {
    await renderWithIntl(<SkillsPage />);

    const spoken = screen.getByRole("region", { name: "Spoken languages" });
    expect(within(spoken).getByText("Native")).toBeInTheDocument();
    expect(within(spoken).getByText("Intermediate")).toBeInTheDocument();
    expect(within(spoken).getByText("Beginner")).toBeInTheDocument();
  });

  it("has the contact section the experience page links to", async () => {
    await renderWithIntl(<SkillsPage />);

    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Let's build something good",
    });
    const section = heading.closest("section");
    expect(section).toHaveAttribute("id", "contact");
    expect(screen.getByText("Available for new projects")).toBeInTheDocument();
    expect(section).toHaveTextContent(
      "Send me a message and I will reply by email."
    );
  });
});
