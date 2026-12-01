"use client";

import { useTranslations } from "next-intl";

import { FOCUS_RING, NAV_ITEMS } from "@/components/layout/site-links";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type MainNavProps = Readonly<{
  className?: string;
}>;

/** Desktop navigation in the top bar; marks the current page. */
export function MainNav({ className }: MainNavProps): React.JSX.Element {
  const t = useTranslations("UI.nav");
  const pathname = usePathname();

  return (
    <nav
      aria-label={t("label")}
      className={className}
    >
      <ul className="flex items-center gap-1">
        {NAV_ITEMS.map(({ key, href }) => {
          const current = pathname === href;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-md px-3 text-sm transition-colors",
                  FOCUS_RING,
                  current
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
