import {
  BookOpen,
  Building2,
  ChevronDown,
  CircleCheck,
  ExternalLink,
  GraduationCap,
  Laptop,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { LevelBadge } from "@/components/layout/level-badge";
import { MonthRange } from "@/components/layout/month-range";
import { PageHeader } from "@/components/layout/page-header";
import { FOCUS_RING } from "@/components/layout/site-links";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useEducation } from "@/i18n/content";
import type { IEducationProgram } from "@/i18n/content-schema";
import { cn } from "@/lib/utils";

type ProgramCardProps = Readonly<{
  id: string;
  program: IEducationProgram;
}>;

function ProgramCard({ id, program }: ProgramCardProps): React.JSX.Element {
  const t = useTranslations("UI.pages.education");
  const inProgress = program.status === "inProgress";
  const Icon = inProgress ? GraduationCap : Laptop;
  // The title in the language of the diploma, when the locale translates it.
  const originalTitle =
    program.originalTitle === program.title ? undefined : program.originalTitle;

  return (
    <li>
      <Card>
        <CardContent className="flex items-start gap-4">
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted"
          >
            <Icon className="size-6 text-primary" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
              <h2
                id={`program-${id}`}
                className="text-lg font-semibold text-balance"
              >
                {program.title}
              </h2>
              <MonthRange
                start={program.start}
                end={program.end}
                expected={inProgress}
                className="shrink-0 text-xs font-medium text-muted-foreground"
              />
            </div>
            {originalTitle === undefined ? null : (
              <p
                lang="es"
                className="text-xs text-muted-foreground italic"
              >
                {t("originalTitle", { title: originalTitle })}
              </p>
            )}
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {program.institution}
              </span>
              <span
                aria-hidden
                className="size-1 rounded-full bg-muted-foreground"
              />
              <span>{program.location}</span>
            </p>
            <Badge variant="secondary">
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  inProgress ? "bg-success" : "bg-muted-foreground"
                )}
              />
              {inProgress ? t("inProgress") : t("completed")}
            </Badge>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {program.description}
            </p>
            {program.scope === undefined ? null : (
              <Collapsible
                defaultOpen
                className="pt-1"
              >
                <CollapsibleTrigger
                  className={cn(
                    "group/scope inline-flex items-center gap-1 rounded-md text-sm font-medium",
                    FOCUS_RING
                  )}
                >
                  {t("scope")}
                  <ChevronDown
                    aria-hidden
                    className="size-4 transition-transform group-data-panel-open/scope:rotate-180"
                  />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <ul className="mt-3 grid gap-2 rounded-lg bg-muted/50 p-4 text-sm">
                    {Object.entries(program.scope).map(([key, area]) => (
                      <li
                        key={key}
                        className="flex items-start gap-2"
                      >
                        <CircleCheck
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        />
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

/**
 * Education (Stitch "Education"): the programs, the active independent
 * studies, and the institutions with their official websites. No campus
 * photos or logos (owner decision, A6).
 */
export function EducationPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.education");
  const education = useEducation();

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="flex flex-col gap-6 xl:col-span-8">
          <ul
            aria-label={t("programs")}
            className="flex flex-col gap-6"
          >
            {Object.entries(education.programs).map(([key, program]) => (
              <ProgramCard
                key={key}
                id={key}
                program={program}
              />
            ))}
          </ul>
          <section
            aria-labelledby="education-studies"
            className="flex flex-col gap-4 rounded-xl bg-muted/50 p-6"
          >
            <h2
              id="education-studies"
              className="flex items-center gap-3 text-base font-semibold"
            >
              <BookOpen
                aria-hidden
                className="size-5 text-primary"
              />
              {t("studies")}
            </h2>
            <ul className="flex flex-col gap-3">
              {Object.entries(education.studies).map(([key, study]) => (
                <li
                  key={key}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {study.name}
                    <LevelBadge level={study.level} />
                  </span>
                  <Badge variant="outline">
                    <span
                      aria-hidden
                      className="size-2 rounded-full bg-success"
                    />
                    {t("ongoing")}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section
          aria-labelledby="education-institutions"
          className="xl:col-span-4"
        >
          <Card>
            <CardContent className="flex flex-col gap-4">
              <h2
                id="education-institutions"
                className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
              >
                {t("institutions")}
              </h2>
              <ul className="flex flex-col gap-4">
                {Object.entries(education.institutions).map(
                  ([key, institution]) => (
                    <li
                      key={key}
                      className="flex items-start gap-3"
                    >
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted"
                      >
                        <Building2 className="size-4 text-primary" />
                      </span>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="text-sm font-semibold">
                          {institution.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {institution.detail}
                        </span>
                        {institution.url === undefined ? null : (
                          <a
                            href={institution.url}
                            target="_blank"
                            rel="noopener"
                            className={cn(
                              "inline-flex w-fit items-center gap-1 rounded-sm text-xs font-medium underline underline-offset-4",
                              FOCUS_RING
                            )}
                          >
                            {t("website", { name: institution.name })}
                            <ExternalLink
                              aria-hidden
                              className="size-3"
                            />
                          </a>
                        )}
                      </div>
                    </li>
                  )
                )}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>
    </>
  );
}
