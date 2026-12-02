import { z } from "@/lib/zod";

/**
 * Schemas of the personal content in `messages/{locale}/content/`
 * (MASTERPLAN 4.4). Lists are objects with stable keys; dates and levels are
 * stored as ISO months and enum values and formatted by the components.
 */

/** Skill and language levels (D5): never numeric. */
export const LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "native",
] as const;

export type Level = (typeof LEVELS)[number];

/** Where an education program stands. */
export const PROGRAM_STATUSES = ["inProgress", "completed"] as const;

export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];

/** End of a role that has not ended yet. */
export const PRESENT = "present";

/**
 * Icons a skill can show: technology marks from Simple Icons, generic lucide
 * icons for concepts without a mark, and the flags of the language switcher.
 * The components map each id to its drawing.
 */
export const BRAND_ICONS = [
  "typescript",
  "javascript",
  "python",
  "react",
  "nextjs",
  "tailwind",
  "html",
  "css",
  "node",
  "express",
  "fastapi",
  "flask",
  "postgresql",
  "mongodb",
  "docker",
  "linux",
  "git",
  "github",
  "gitlab",
  "googleCloud",
  "terraform",
  "anthropic",
  "jira",
] as const;

export const GENERIC_ICONS = ["database", "webhook", "workflow"] as const;

export const FLAG_ICONS = ["flagUs", "flagEs", "flagBr", "flagFr"] as const;

export type BrandIcon = (typeof BRAND_ICONS)[number];
export type GenericIcon = (typeof GENERIC_ICONS)[number];
export type FlagIcon = (typeof FLAG_ICONS)[number];
export type SkillIconId = BrandIcon | GenericIcon | FlagIcon;

const SKILL_ICON = z.enum([...BRAND_ICONS, ...GENERIC_ICONS, ...FLAG_ICONS]);

// ISO year and month, for example "2024-11".
const ISO_MONTH = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const TEXT = z.string().trim().min(1);

// A list keyed by stable, non-numeric ids (MASTERPLAN 4.4).
function keyed<T extends z.ZodType>(value: T): z.ZodRecord<z.ZodString, T> {
  return z.record(z.string().regex(/^[a-z][A-Za-z]*$/), value);
}

export const PROFILE_SCHEMA = z.object({
  summary: TEXT,
  primaryTrack: TEXT,
  keySkills: keyed(z.object({ name: TEXT, icon: SKILL_ICON })),
});

export const EXPERIENCE_SCHEMA = z.object({
  entries: keyed(
    z.object({
      role: TEXT,
      company: TEXT,
      location: TEXT,
      start: ISO_MONTH,
      end: z.union([ISO_MONTH, z.literal(PRESENT)]),
      highlights: keyed(TEXT),
      technologies: keyed(TEXT),
    })
  ),
});

export const EDUCATION_SCHEMA = z.object({
  programs: keyed(
    z.object({
      title: TEXT,
      originalTitle: TEXT.optional(),
      institution: TEXT,
      location: TEXT,
      start: ISO_MONTH,
      end: ISO_MONTH,
      status: z.enum(PROGRAM_STATUSES),
      description: TEXT,
      scope: keyed(TEXT).optional(),
    })
  ),
  institutions: keyed(
    z.object({
      name: TEXT,
      detail: TEXT,
      url: z.url({ protocol: /^https$/ }).optional(),
    })
  ),
  studies: keyed(z.object({ name: TEXT, level: z.enum(LEVELS) })),
});

const SKILL_GROUP = z.object({
  title: TEXT,
  items: keyed(
    z.object({ name: TEXT, level: z.enum(LEVELS), icon: SKILL_ICON })
  ),
});

export const SKILLS_SCHEMA = z.object({
  groups: keyed(SKILL_GROUP),
  spoken: SKILL_GROUP,
  contact: z.object({ description: TEXT }),
});

export type IProfile = Readonly<z.infer<typeof PROFILE_SCHEMA>>;
export type IExperience = Readonly<z.infer<typeof EXPERIENCE_SCHEMA>>;
export type IExperienceEntry = IExperience["entries"][string];
export type IEducation = Readonly<z.infer<typeof EDUCATION_SCHEMA>>;
export type IEducationProgram = IEducation["programs"][string];
export type ISkills = Readonly<z.infer<typeof SKILLS_SCHEMA>>;
export type ISkillGroup = z.infer<typeof SKILL_GROUP>;
