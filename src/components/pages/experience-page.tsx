import {
  ArrowRight,
  Briefcase,
  ShieldCheck,
  SquareTerminal,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { MonthRange } from "@/components/layout/month-range";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { useExperience } from "@/i18n/content";
import { PRESENT } from "@/i18n/content-schema";
import type { IExperienceEntry } from "@/i18n/content-schema";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

type ExperienceItemProps = Readonly<{
  id: string;
  entry: IExperienceEntry;
  current: boolean;
}>;

function ExperienceItem({
  id,
  entry,
  current,
}: ExperienceItemProps): React.JSX.Element {
  const t = useTranslations("UI.pages.experience");
  const Icon = current ? SquareTerminal : Briefcase;
  const titleId = `experience-${id}`;

  return (
    <li className="relative flex items-start gap-4 pb-10 last:pb-0 md:gap-6">
      <span
        aria-hidden
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg ring-4 ring-background",
          current
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-secondary-foreground"
        )}
      >
        <Icon className="size-4" />
      </span>
      <Card className="min-w-0 flex-1">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
            <div className="flex flex-col gap-0.5">
              <h2
                id={titleId}
                className="text-lg font-semibold"
              >
                {entry.role}
              </h2>
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {entry.company}
                </span>
                <span
                  aria-hidden
                  className="size-1 rounded-full bg-muted-foreground"
                />
                <span>{entry.location}</span>
              </p>
            </div>
            <MonthRange
              start={entry.start}
              end={entry.end}
              className="shrink-0 text-sm font-medium"
            />
          </div>
          <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
            {Object.entries(entry.highlights).map(([key, highlight]) => (
              <li
                key={key}
                className="flex items-start gap-2.5"
              >
                <span
                  aria-hidden
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
          <ul
            aria-label={t("technologies")}
            className="flex flex-wrap gap-2"
          >
            {Object.entries(entry.technologies).map(([key, technology]) => (
              <li
                key={key}
                className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
              >
                {technology}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </li>
  );
}

/**
 * Experience (Stitch "Experience"): header, the timeline of roles in the
 * order of the resume, and the call to action that leads to the contact
 * section.
 */
export function ExperiencePage(): React.JSX.Element {
  const t = useTranslations("UI.pages.experience");
  const experience = useExperience();

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <div className="relative">
        {/* The rail behind the timeline icons. */}
        <span
          aria-hidden
          className="absolute top-4 bottom-10 left-4 w-px bg-border"
        />
        <ol className="relative flex flex-col">
          {Object.entries(experience.entries).map(([key, entry]) => (
            <ExperienceItem
              key={key}
              id={key}
              entry={entry}
              current={entry.end === PRESENT}
            />
          ))}
        </ol>
      </div>
      <Card className="mt-12 bg-muted/50 shadow-none ring-0">
        <CardContent className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-background">
              <ShieldCheck
                aria-hidden
                className="size-6 text-primary"
              />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{t("ctaTitle")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("ctaDescription")}
              </p>
            </div>
          </div>
          <Link
            href="/skills#contact"
            className={buttonVariants()}
          >
            {t("ctaLink")}
            <ArrowRight
              aria-hidden
              data-icon="inline-end"
            />
          </Link>
        </CardContent>
      </Card>
    </>
  );
}
