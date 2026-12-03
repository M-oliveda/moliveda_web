// @vitest-environment node
import { describe, expect, it } from "vitest";

import { buildResumeModel } from "@/features/resume/resume-model";
import { LOCALES } from "@/i18n/routing";

describe("buildResumeModel", () => {
  it("builds the English resume from the content", async () => {
    const model = await buildResumeModel("en");

    expect(model.language).toBe("en");
    expect(model.name).toBe("Mauricio Oliveda");
    expect(model.title).toBe("Professional Software Developer");
    expect(model.contact).toEqual([
      "maurioliveda@gmail.com",
      "Uruguaiana, Brazil",
      "linkedin.com/in/moliveda",
      "github.com/m-oliveda",
    ]);
    expect(model.headings.experience).toBe("Professional experience");

    const smartup = model.experience.find((role) => role.key === "smartup");
    expect(smartup?.period).toBe("Nov 2024 – Apr 2026");
    expect(smartup?.highlights.length).toBeGreaterThan(0);

    const unl = model.education.find((program) => program.key === "unl");
    expect(unl?.period).toBe("Feb 2024 – Expected Jul 2027");

    expect(model.skills.at(-1)).toEqual({
      key: "spoken",
      label: "Languages: ",
      value: expect.stringContaining("Spanish (Native)") as unknown,
    });
    expect(model.skills[0]?.value).toContain("TypeScript, JavaScript");
  });

  it("formats the French separators and the open end of a role", async () => {
    const model = await buildResumeModel("fr");

    expect(model.language).toBe("fr");
    expect(model.skills.at(-1)?.label).toBe("Langues : ");
    expect(
      model.experience.find((role) => role.key === "freelance")?.period
    ).toMatch(/Aujourd'hui$/);
  });

  it.each(LOCALES)("leaves no section empty in %s", async (locale) => {
    const model = await buildResumeModel(locale);

    expect(model.summary.length).toBeGreaterThan(0);
    expect(model.experience.length).toBeGreaterThan(0);
    expect(model.education.length).toBeGreaterThan(0);
    expect(model.skills.length).toBeGreaterThan(1);
  });
});
