import { useTranslations } from "next-intl";

import { LevelBadge } from "@/components/layout/level-badge";
import { PageHeader } from "@/components/layout/page-header";
import { SkillIcon } from "@/components/layout/skill-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContactDialog } from "@/features/contact/contact-dialog";
import { useSkills } from "@/i18n/content";
import type { ISkillGroup } from "@/i18n/content-schema";

const ALL = "all";

type SkillListProps = Readonly<{
  group: ISkillGroup;
  labelledBy: string;
}>;

function SkillList({ group, labelledBy }: SkillListProps): React.JSX.Element {
  return (
    <ul
      aria-labelledby={labelledBy}
      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
    >
      {Object.entries(group.items).map(([key, skill]) => (
        <li
          key={key}
          className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
        >
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <SkillIcon
              icon={skill.icon}
              className="text-muted-foreground"
            />
            {skill.name}
          </span>
          <LevelBadge level={skill.level} />
        </li>
      ))}
    </ul>
  );
}

type SkillGroupCardProps = Readonly<{
  id: string;
  group: ISkillGroup;
}>;

function SkillGroupCard({ id, group }: SkillGroupCardProps): React.JSX.Element {
  const headingId = `skills-${id}`;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <h2
          id={headingId}
          className="text-base font-semibold"
        >
          {group.title}
        </h2>
        <SkillList
          group={group}
          labelledBy={headingId}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Skills (Stitch "Skills & Contact"): the skill groups as tabs, the spoken
 * languages, and the contact section. "All" is the default tab, so every
 * group is visible without JavaScript. Levels are words, never bars (D5).
 */
export function SkillsPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.skills");
  const skills = useSkills();
  const groups = Object.entries(skills.groups);

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <Tabs defaultValue={ALL}>
        {/* Scrolls sideways on narrow screens instead of overflowing. */}
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList aria-label={t("groups")}>
            <TabsTrigger value={ALL}>{t("all")}</TabsTrigger>
            {groups.map(([key, group]) => (
              <TabsTrigger
                key={key}
                value={key}
              >
                {group.title}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent
          value={ALL}
          className="flex flex-col gap-6 pt-4"
        >
          {groups.map(([key, group]) => (
            <SkillGroupCard
              key={key}
              id={key}
              group={group}
            />
          ))}
        </TabsContent>
        {groups.map(([key, group]) => (
          <TabsContent
            key={key}
            value={key}
            className="pt-4"
          >
            <SkillGroupCard
              id={`${key}-tab`}
              group={group}
            />
          </TabsContent>
        ))}
      </Tabs>
      <section
        aria-labelledby="skills-spoken"
        className="mt-10"
      >
        <SkillGroupCard
          id="spoken"
          group={skills.spoken}
        />
      </section>
      <section
        id="contact"
        aria-labelledby="contact-title"
        className="mt-12 flex scroll-mt-24 flex-col items-start gap-4 border-t border-border pt-10"
      >
        <Badge variant="secondary">
          <span
            aria-hidden
            className="size-2 rounded-full bg-success"
          />
          {t("available")}
        </Badge>
        <h2
          id="contact-title"
          className="text-4xl font-bold tracking-tight text-balance sm:text-5xl"
        >
          {t("ctaTitle")}
        </h2>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {skills.contact.description}
        </p>
        <ContactDialog size="lg" />
      </section>
    </>
  );
}
