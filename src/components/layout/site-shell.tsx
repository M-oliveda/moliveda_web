import { useTranslations } from "next-intl";

import { MobileNav } from "@/components/layout/mobile-nav";
import { ProfileCard } from "@/components/layout/profile-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { FOCUS_RING } from "@/components/layout/site-links";
import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

export type SiteShellProps = Readonly<{
  children: ReactNode;
  year: number;
}>;

/**
 * Layout of every locale page (Stitch screens): profile sidebar from `lg`,
 * top bar, the single `<main>`, footer, and the bottom navigation below `lg`.
 */
export function SiteShell({
  children,
  year,
}: SiteShellProps): React.JSX.Element {
  const t = useTranslations("UI");

  return (
    <>
      <a
        href="#main"
        className={cn(
          "sr-only rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50",
          FOCUS_RING
        )}
      >
        {t("skipLink")}
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-80 overflow-y-auto border-r border-border bg-muted/50 p-6 lg:block">
        {/* Profile links at the bottom of the sidebar, as in Stitch. */}
        <ProfileCard className="min-h-full justify-between" />
      </aside>
      <div className="flex min-h-dvh flex-col pb-16 lg:pb-0 lg:pl-80">
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="w-full max-w-5xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8 lg:py-10"
        >
          {children}
        </main>
        <SiteFooter year={year} />
      </div>
      <MobileNav />
    </>
  );
}
