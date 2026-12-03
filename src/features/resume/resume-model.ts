import "server-only";

import { createFormatter, createTranslator } from "next-intl";

import {
  getContactEmail,
  GITHUB_URL,
  LINKEDIN_URL,
} from "@/components/layout/site-links";
import { loadContent } from "@/i18n/content";
import { loadMessages } from "@/i18n/messages";
import { formatPeriod } from "@/i18n/period";
import type { IPeriodTexts } from "@/i18n/period";
import type { AppLocale } from "@/i18n/routing";
import { HTML_LANG } from "@/i18n/routing";

/** One role of the experience section. */
export interface IResumeRole {
  readonly key: string;
  readonly company: string;
  readonly location: string;
  readonly role: string;
  readonly period: string;
  readonly highlights: readonly string[];
}

/** One program of the education section. */
export interface IResumeProgram {
  readonly key: string;
  readonly institution: string;
  readonly location: string;
  readonly title: string;
  readonly period: string;
}

/** One line of the skills section: "Frontend: React, Next.js, ...". */
export interface IResumeSkillLine {
  readonly key: string;
  /** The group with its separator, for example "Frontend: ". */
  readonly label: string;
  readonly value: string;
}

/**
 * Every text of the resume PDF, translated and formatted for one locale. The
 * document component only lays it out, so it needs no next-intl context.
 */
export interface IResumeModel {
  readonly language: string;
  readonly name: string;
  readonly title: string;
  readonly documentTitle: string;
  readonly contact: readonly string[];
  readonly summary: string;
  readonly headings: Readonly<
    Record<"experience" | "education" | "skills", string>
  >;
  readonly experience: readonly IResumeRole[];
  readonly education: readonly IResumeProgram[];
  readonly skills: readonly IResumeSkillLine[];
}

// "React, Next.js, Tailwind CSS": a plain comma list, as in the resume.
// `Intl.ListFormat` adds "and"/"et"/"e" before the last item in every style.
function plainList(items: readonly string[]): string {
  return items.join(", ");
}

// "https://www.linkedin.com/in/moliveda" → "linkedin.com/in/moliveda".
function displayUrl(url: string): string {
  return url.replace(/^https:\/\/(www\.)?/, "");
}

/** Builds the resume of `locale` from its content namespaces (D26). */
export async function buildResumeModel(
  locale: AppLocale
): Promise<IResumeModel> {
  const [messages, content] = await Promise.all([
    loadMessages(locale),
    loadContent(locale),
  ]);
  const t = createTranslator({ locale, messages, namespace: "UI" });
  const format = createFormatter({ locale });
  const periodTexts: IPeriodTexts = {
    present: t("dates.present"),
    expected: (date) => t("dates.expected", { date }),
    range: (start, end) => t("dates.range", { start, end }),
  };

  const experience = Object.entries(content.experience.entries).map(
    ([key, entry]): IResumeRole => ({
      key,
      company: entry.company,
      location: entry.location,
      role: entry.role,
      period: formatPeriod(entry, format, periodTexts),
      highlights: Object.values(entry.highlights),
    })
  );

  const education = Object.entries(content.education.programs).map(
    ([key, program]): IResumeProgram => ({
      key,
      institution: program.institution,
      location: program.location,
      title: program.title,
      period: formatPeriod(
        { ...program, expected: program.status === "inProgress" },
        format,
        periodTexts
      ),
    })
  );

  const groups = Object.entries(content.skills.groups).map(
    ([key, group]): IResumeSkillLine => ({
      key,
      label: t("resume.pdf.label", { label: group.title }),
      value: plainList(Object.values(group.items).map((item) => item.name)),
    })
  );
  const spoken: IResumeSkillLine = {
    key: "spoken",
    label: t("resume.pdf.label", { label: t("resume.pdf.languages") }),
    value: plainList(
      Object.values(content.skills.spoken.items).map((item) =>
        t("resume.pdf.level", {
          name: item.name,
          level: t(`levels.${item.level}`),
        })
      )
    ),
  };

  return {
    language: HTML_LANG[locale],
    name: t("profile.name"),
    title: t("profile.title"),
    documentTitle: t("resume.title"),
    contact: [
      getContactEmail(),
      t("profile.location"),
      displayUrl(LINKEDIN_URL),
      displayUrl(GITHUB_URL),
    ],
    summary: content.profile.summary,
    headings: {
      experience: t("resume.pdf.experience"),
      education: t("resume.pdf.education"),
      skills: t("resume.pdf.skills"),
    },
    experience,
    education,
    skills: [...groups, spoken],
  };
}
