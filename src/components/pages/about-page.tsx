import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { PlaceholderCard } from "@/components/layout/placeholder-card";
import { ProfileCard } from "@/components/layout/profile-card";
import { Separator } from "@/components/ui/separator";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

/**
 * About (Stitch "About"): the profile card on mobile, the hero with the
 * professional title, and the summary section. Summary text and key skills
 * arrive with the content in Phase 5.
 */
export function AboutPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.about");
  const placeholder = useTranslations("UI.placeholder");

  return (
    <>
      <ProfileCard className="mb-10 rounded-xl bg-muted/50 p-6 lg:hidden" />
      <section className="flex flex-col items-center gap-6 pb-12 text-center lg:pt-12">
        {/* Long French and Portuguese words must fit 320 px (WCAG 1.4.10). */}
        <h1 className="text-4xl font-bold tracking-tighter text-balance hyphens-auto sm:text-5xl lg:text-6xl">
          {t("title")}
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          {placeholder("description")}
        </p>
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
        <PlaceholderCard />
      </section>
    </>
  );
}
