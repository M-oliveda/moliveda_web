import { Code, MapPin } from "lucide-react";
import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";

import { GitHubIcon, LinkedInIcon } from "@/components/layout/brand-icons";
import {
  GITHUB_URL,
  LINKEDIN_URL,
  PROFILE_IMAGE_SRC,
} from "@/components/layout/site-links";
import { Badge } from "@/components/ui/badge";
import { ContactDialog } from "@/features/contact/contact-dialog";
import { ResumeDialog } from "@/features/resume/resume-dialog";
import { useProfile } from "@/i18n/content";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

export type ProfileCardProps = Readonly<{
  className?: string;
}>;

/**
 * Identity block of the desktop sidebar and the mobile About page (Stitch
 * "About"): photo, name, title (D7), remote badge, location, primary track
 * (Appendix B), profile links, the resume download and the contact button
 * (Stitch "Privacy Notice" sidebar).
 */
export function ProfileCard({
  className,
}: ProfileCardProps): React.JSX.Element {
  const t = useTranslations("UI.profile");
  const profile = useProfile();
  // Optimized 1x/2x sources without the next/image client runtime (about
  // 5 kB per page); `getImageProps` runs on the server only.
  const { props: photo } = getImageProps({
    src: PROFILE_IMAGE_SRC,
    alt: t("photoAlt"),
    width: 64,
    height: 64,
  });

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="flex flex-col gap-4">
        {/* Wraps so the longest badge (French) fits 320 px (WCAG 1.4.10). */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Portrait photo, cropped square from the top to keep the face. */}
          <picture className="shrink-0">
            <img
              {...photo}
              alt={t("photoAlt")}
              className="size-16 rounded-xl object-cover object-top shadow-sm"
            />
          </picture>
          <Badge variant="secondary">
            <span
              aria-hidden
              className="size-2 rounded-full bg-success"
            />
            {t("openToRemote")}
          </Badge>
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-2xl font-semibold tracking-tight">{t("name")}</p>
          <p className="text-sm font-medium tracking-wide text-muted-foreground">
            {t("title")}
          </p>
        </div>
        <p className="inline-flex w-fit items-center gap-1.5 rounded-sm bg-background px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground">
          <MapPin
            aria-hidden
            className="size-4"
          />
          {t("location")}
        </p>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-background p-4">
          <p className="flex flex-col gap-0.5">
            <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {t("primaryTrack")}
            </span>
            <span className="text-base font-semibold">
              {profile.primaryTrack}
            </span>
          </p>
          <Code
            aria-hidden
            className="size-6 shrink-0 text-primary"
          />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <nav
          aria-label={t("links")}
          className="self-center"
        >
          <ul className="flex items-center gap-2">
            <li>
              <a
                href={GITHUB_URL}
                target="_blank"
                aria-label={t("github")}
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <GitHubIcon className="size-5" />
              </a>
            </li>
            <li>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                aria-label={t("linkedin")}
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <LinkedInIcon className="size-5" />
              </a>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ResumeDialog className="flex-1" />
          <ContactDialog
            variant="outline"
            iconOnly
          />
        </div>
      </div>
    </div>
  );
}
