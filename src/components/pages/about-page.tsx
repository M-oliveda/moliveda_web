import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { ProfileCard } from "@/components/layout/profile-card";
import { SkillIcon } from "@/components/layout/skill-icon";
import { Separator } from "@/components/ui/separator";
import { useProfile } from "@/i18n/content";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

/**
 * About (Stitch "About"): the profile card on mobile, the hero with the
 * professional title, and the summary with the key skills.
 */
export function AboutPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.about");
  const profile = useProfile();

  return (
    <>
      <ProfileCard className="mb-10 rounded-xl bg-muted/50 p-6 lg:hidden" />
      <section className="flex flex-col items-center gap-6 pb-12 text-center lg:pt-12">
        {/* Long French and Portuguese words must fit 320 px (WCAG 1.4.10). */}
        <h1 className="text-4xl font-bold tracking-tighter text-balance hyphens-auto sm:text-5xl lg:text-6xl">
          {t("title")}
        </h1>
        <Link
          href="/experience"
          className={cn(
            buttonVariants({ variant: "secondary", size: "lg" }),
            "rounded-full"
          )}
        >
          {t("cta")}
          <ArrowRight
            aria-hidden
            data-icon="inline-end"
          />
        </Link>
      </section>
      <Separator />
      <section
        aria-labelledby="about-summary"
        className="flex flex-col gap-6 pt-10"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="about-summary"
            className="text-2xl font-semibold tracking-tight"
          >
            {t("summaryTitle")}
          </h2>
          <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
            {t("eyebrow")}
          </p>
        </div>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          {profile.summary}
        </p>
        <div className="flex flex-col gap-3">
          <h3
            id="about-key-skills"
            className="text-sm font-semibold"
          >
            {t("keySkills")}
          </h3>
          <ul
            aria-labelledby="about-key-skills"
            className="flex flex-wrap gap-2"
          >
            {Object.entries(profile.keySkills).map(([key, skill]) => (
              <li
                key={key}
                className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground"
              >
                <SkillIcon icon={skill.icon} />
                {skill.name}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
