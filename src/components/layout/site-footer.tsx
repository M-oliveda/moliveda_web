import { useTranslations } from "next-intl";

import { GitHubIcon } from "@/components/layout/brand-icons";
import { FOCUS_RING, SOURCE_CODE_URL } from "@/components/layout/site-links";
import { cn } from "@/lib/utils";

export type SiteFooterProps = Readonly<{
  year: number;
}>;

/**
 * Copyright and the AGPL source link. The privacy notice link joins it with
 * the privacy page in Phase 5.
 */
export function SiteFooter({ year }: SiteFooterProps): React.JSX.Element {
  const t = useTranslations("UI.footer");

  return (
    <footer className="border-t border-border px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tracking-wide text-muted-foreground">
        <p>{t("copyright", { year })}</p>
        <a
          href={SOURCE_CODE_URL}
          target="_blank"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-sm underline-offset-4 hover:text-foreground hover:underline",
            FOCUS_RING
          )}
        >
          <GitHubIcon className="size-3.5 shrink-0" />
          {t("source")}
        </a>
      </div>
    </footer>
  );
}
