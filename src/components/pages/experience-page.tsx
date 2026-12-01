import { ArrowRight, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/lib/button-variants";

/**
 * Experience (Stitch "Experience"): header, the timeline (Phase 5 content) and
 * the call to action that leads to the contact section.
 */
export function ExperiencePage(): React.JSX.Element {
  const t = useTranslations("UI.pages.experience");
  const placeholder = useTranslations("UI.placeholder");

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <PlaceholderCard />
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
                {placeholder("description")}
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
