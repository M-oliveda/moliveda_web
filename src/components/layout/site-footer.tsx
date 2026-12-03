import { useTranslations } from "next-intl";

import { GitHubIcon } from "@/components/layout/brand-icons";
import { FOCUS_RING, SOURCE_CODE_URL } from "@/components/layout/site-links";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type SiteFooterProps = Readonly<{
  year: number;
}>;

/** Copyright, the privacy notice and the AGPL source link (MASTERPLAN 4.2). */
export function SiteFooter({ year }: SiteFooterProps): React.JSX.Element {
  const t = useTranslations("UI.footer");

  return (
    <footer className="border-t border-border px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tracking-wide text-muted-foreground">
        <p>{t("copyright", { year })}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/privacy"
            className={cn(
              "rounded-sm underline-offset-4 hover:text-foreground hover:underline",
              FOCUS_RING
            )}
          >
            {t("privacy")}
          </Link>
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
      </div>
    </footer>
  );
}
