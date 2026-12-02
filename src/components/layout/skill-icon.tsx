import { Database, Webhook, Workflow } from "lucide-react";
import {
  siAnthropic,
  siCss,
  siDocker,
  siExpress,
  siFastapi,
  siFlask,
  siGit,
  siGithub,
  siGitlab,
  siGooglecloud,
  siHtml5,
  siJavascript,
  siJira,
  siLinux,
  siMongodb,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPython,
  siReact,
  siTailwindcss,
  siTerraform,
  siTypescript,
} from "simple-icons";

import { LOCALE_FLAGS } from "@/components/layout/locale-flags";
import type {
  BrandIcon,
  FlagIcon,
  GenericIcon,
  SkillIconId,
} from "@/i18n/content-schema";
import { cn } from "@/lib/utils";

import type { LucideIcon } from "lucide-react";
import type { SimpleIcon } from "simple-icons";

// Technology marks from Simple Icons (CC0 package; each mark stays its
// owner's trademark, THIRD_PARTY_NOTICES.md). Drawn in `currentColor`, never
// in the brand color, so they follow the theme and the palette (DESIGN.md).
const BRAND: Readonly<Record<BrandIcon, SimpleIcon>> = {
  typescript: siTypescript,
  javascript: siJavascript,
  python: siPython,
  react: siReact,
  nextjs: siNextdotjs,
  tailwind: siTailwindcss,
  html: siHtml5,
  css: siCss,
  node: siNodedotjs,
  express: siExpress,
  fastapi: siFastapi,
  flask: siFlask,
  postgresql: siPostgresql,
  mongodb: siMongodb,
  docker: siDocker,
  linux: siLinux,
  git: siGit,
  github: siGithub,
  gitlab: siGitlab,
  googleCloud: siGooglecloud,
  terraform: siTerraform,
  anthropic: siAnthropic,
  jira: siJira,
};

// Concepts that have no mark.
const GENERIC: Readonly<Record<GenericIcon, LucideIcon>> = {
  database: Database,
  webhook: Webhook,
  workflow: Workflow,
};

// The flags of the language switcher (owner's choice).
const FLAG: Readonly<Record<FlagIcon, string>> = {
  flagUs: LOCALE_FLAGS.en,
  flagEs: LOCALE_FLAGS.es,
  flagBr: LOCALE_FLAGS.pt,
  flagFr: LOCALE_FLAGS.fr,
};

function isBrand(icon: SkillIconId): icon is BrandIcon {
  return icon in BRAND;
}

function isGeneric(icon: SkillIconId): icon is GenericIcon {
  return icon in GENERIC;
}

export type SkillIconProps = Readonly<{
  icon: SkillIconId;
  className?: string;
}>;

/**
 * The icon next to a skill or language name. Decorative: the name is always
 * written next to it.
 */
export function SkillIcon({
  icon,
  className,
}: SkillIconProps): React.JSX.Element {
  if (isBrand(icon)) {
    return (
      <svg
        aria-hidden
        data-skill-icon={icon}
        viewBox="0 0 24 24"
        className={cn("size-4 shrink-0 fill-current", className)}
      >
        <path d={BRAND[icon].path} />
      </svg>
    );
  }
  if (isGeneric(icon)) {
    const Icon = GENERIC[icon];
    return (
      <Icon
        aria-hidden
        data-skill-icon={icon}
        className={cn("size-4 shrink-0", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      data-skill-icon={icon}
      className={cn(
        "h-3 w-4 shrink-0 rounded-xs bg-cover bg-center",
        className
      )}
      style={{ backgroundImage: `url("${FLAG[icon]}")` }}
    />
  );
}
