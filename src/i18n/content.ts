import { useMessages } from "next-intl";

import {
  EDUCATION_SCHEMA,
  EXPERIENCE_SCHEMA,
  PROFILE_SCHEMA,
  SKILLS_SCHEMA,
} from "@/i18n/content-schema";
import type {
  IEducation,
  IExperience,
  IProfile,
  ISkills,
} from "@/i18n/content-schema";
import { loadMessages } from "@/i18n/messages";
import type { AppLocale } from "@/i18n/routing";
import type { z } from "@/lib/zod";

/**
 * The only reader of the personal content (MASTERPLAN 4.4, D26). Each hook
 * reads one content namespace of the current locale and validates it, so a
 * page never renders content with a missing or malformed field.
 *
 * The content namespaces are not sent to Client Components (see
 * `pickClientMessages`), so these hooks run in Server Components only.
 */

/** Thrown when a content namespace does not match its schema. */
export class ContentError extends Error {
  readonly namespace: string;
  readonly paths: readonly string[];

  constructor(namespace: string, paths: readonly string[]) {
    super(`Invalid content in ${namespace}: ${paths.join(", ")}`);
    this.name = "ContentError";
    this.namespace = namespace;
    this.paths = paths;
  }
}

/** Validates `value` against `schema`; lists the failing paths on error. */
export function parseContent<T extends z.ZodType>(
  schema: T,
  value: unknown,
  namespace: string
): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const paths = result.error.issues.map((issue) =>
      issue.path.length === 0 ? "(root)" : issue.path.join(".")
    );
    throw new ContentError(namespace, paths);
  }
  return result.data;
}

/** Profile summary, primary track and key skills. */
export function useProfile(): IProfile {
  return parseContent(PROFILE_SCHEMA, useMessages().Profile, "Profile");
}

/** Professional experience, in the order of the resume. */
export function useExperience(): IExperience {
  return parseContent(
    EXPERIENCE_SCHEMA,
    useMessages().Experience,
    "Experience"
  );
}

/** Education programs, institutions and independent studies. */
export function useEducation(): IEducation {
  return parseContent(EDUCATION_SCHEMA, useMessages().Education, "Education");
}

/** Skill groups, spoken languages and the contact text of the skills page. */
export function useSkills(): ISkills {
  return parseContent(SKILLS_SCHEMA, useMessages().Skills, "Skills");
}

/** Every content namespace of one locale, validated. */
export interface IContent {
  readonly profile: IProfile;
  readonly experience: IExperience;
  readonly education: IEducation;
  readonly skills: ISkills;
}

/**
 * Reads the content of `locale` outside a React render: the resume PDF and the
 * structured data, which have no next-intl request context.
 */
export async function loadContent(locale: AppLocale): Promise<IContent> {
  const messages = await loadMessages(locale);
  return {
    profile: parseContent(PROFILE_SCHEMA, messages.Profile, "Profile"),
    experience: parseContent(
      EXPERIENCE_SCHEMA,
      messages.Experience,
      "Experience"
    ),
    education: parseContent(EDUCATION_SCHEMA, messages.Education, "Education"),
    skills: parseContent(SKILLS_SCHEMA, messages.Skills, "Skills"),
  };
}

/**
 * The first day of an ISO month (`"2024-11"`) in UTC. Format it with
 * `timeZone: "UTC"` so the month never shifts with the server's zone.
 */
export function isoMonthToDate(month: string): Date {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (match === null) {
    throw new RangeError(`Not an ISO month: ${month}`);
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
}
