"use client";

import { useLocale, useTranslations } from "next-intl";

import { LOCALE_FLAGS } from "@/components/layout/locale-flags";
import { FOCUS_RING } from "@/components/layout/site-links";
import { Link, usePathname } from "@/i18n/navigation";
import { HTML_LANG, LOCALES } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/**
 * EN/ES/PT/FR as plain links to the current page in each locale, so it works
 * without JavaScript. Opening a locale sets the `NEXT_LOCALE` cookie in the
 * proxy (MASTERPLAN 4.1). The accessible name starts with the visible code
 * (WCAG 2.5.3); the flag is decorative.
 */
export function LanguageSwitcher(): React.JSX.Element {
  const t = useTranslations("UI.language");
  const active = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")}>
      <ul className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
        {LOCALES.map((locale) => {
          const current = locale === active;
          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                hrefLang={HTML_LANG[locale]}
                aria-label={`${locale.toUpperCase()} ${t(locale)}`}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "inline-flex h-7 min-w-8 items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold uppercase transition-colors",
                  FOCUS_RING,
                  current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* Decorative: a background image needs no image runtime. */}
                <span
                  aria-hidden
                  className="h-3 w-4 shrink-0 rounded-xs bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${LOCALE_FLAGS[locale]}")`,
                  }}
                />
                {locale}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
