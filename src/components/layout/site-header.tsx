import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { MainNav } from "@/components/layout/main-nav";
import { PROFILE_IMAGE_SRC } from "@/components/layout/site-links";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ContactDialog } from "@/features/contact/contact-dialog";

/**
 * Top bar. Desktop: page navigation, language, theme and, from `xl` (it does
 * not fit at 1024 px next to the sidebar, which has its own contact button),
 * "Contact Me" (Stitch desktop screens). Mobile: photo, name and remote status, language and theme
 * (Stitch mobile screens); the pages are in the bottom navigation.
 */
export function SiteHeader(): React.JSX.Element {
  const t = useTranslations("UI.profile");
  // Optimized 32 px source for the avatar. The photo is decorative here (the
  // name is next to it); the initials show until it loads or without JS.
  const {
    props: { src, srcSet },
  } = getImageProps({
    src: PROFILE_IMAGE_SRC,
    alt: "",
    width: 32,
    height: 32,
  });

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <Avatar>
            <AvatarImage
              src={src}
              srcSet={srcSet}
              alt=""
              className="object-top"
            />
            <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
              {t("initials")}
            </AvatarFallback>
          </Avatar>
          <div className="hidden min-w-0 flex-col min-[360px]:flex">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <span
                aria-hidden
                className="size-1.5 shrink-0 rounded-full bg-success"
              />
              <span className="truncate">{t("openToRemote")}</span>
            </p>
            <p className="truncate text-sm font-semibold">{t("name")}</p>
          </div>
        </div>
        <MainNav className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <ContactDialog className="hidden xl:inline-flex" />
        </div>
      </div>
    </header>
  );
}
