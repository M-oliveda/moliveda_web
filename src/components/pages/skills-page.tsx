import { useTranslations } from "next-intl";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";
import { Badge } from "@/components/ui/badge";

/**
 * Skills (Stitch "Skills & Contact"): header, the skill groups (Phase 5
 * content) and the contact section. The email and the contact button arrive
 * with the contact modal in Phase 5.
 */
export function SkillsPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.skills");
  const placeholder = useTranslations("UI.placeholder");

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <PlaceholderCard />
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
          {placeholder("description")}
        </p>
      </section>
    </>
  );
}
