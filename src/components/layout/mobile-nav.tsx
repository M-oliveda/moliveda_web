"use client";

import { useTranslations } from "next-intl";

import { FOCUS_RING, NAV_ITEMS } from "@/components/layout/site-links";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Bottom navigation below the `lg` breakpoint (Stitch mobile screens). */
export function MobileNav(): React.JSX.Element {
  const t = useTranslations("UI.nav");
  const pathname = usePathname();

  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {NAV_ITEMS.map(({ key, href, icon: Icon }) => {
          const current = pathname === href;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-md text-xs transition-colors",
                  FOCUS_RING,
                  current
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  aria-hidden
                  className="size-5"
                />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
