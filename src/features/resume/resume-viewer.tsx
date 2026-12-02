"use client";

import { FileText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";

import { CopyButton } from "@/components/layout/copy-button";
import { FOCUS_RING } from "@/components/layout/site-links";
import { Badge } from "@/components/ui/badge";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { resumeFileName, resumePath } from "@/features/resume/resume-files";
import { HTML_LANG, LOCALES } from "@/i18n/routing";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

/** Lines of the loading placeholder, as in the Stitch "Resume Modal". */
const SKELETON_LINES = ["w-1/2", "w-1/3", "w-full", "w-5/6", "w-2/3"] as const;

/** Link to the PDF in a new tab, for browsers that cannot embed it. */
export function OpenResumeLink({
  className,
}: Readonly<{ className?: string }>): React.JSX.Element {
  const t = useTranslations("UI.resume");
  const locale = useLocale();
  return (
    <p
      className={cn(
        "flex flex-wrap gap-x-1.5 text-sm text-muted-foreground",
        className
      )}
    >
      <span>{t("fallback")}</span>
      <a
        href={resumePath(locale)}
        target="_blank"
        className={cn(
          "rounded-sm font-medium text-foreground underline underline-offset-4",
          FOCUS_RING
        )}
      >
        {t("openInTab")}
      </a>
    </p>
  );
}

/**
 * Downloads of the resume in the other locales, for visitors who need it in
 * another language than the page. Each name is written and marked up in its
 * own language (WCAG 3.1.2, technique H58).
 */
export function OtherResumeLanguages(): React.JSX.Element {
  const t = useTranslations("UI");
  const locale = useLocale();
  const labelId = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
      <span id={labelId}>{t("resume.otherLanguages")}</span>
      <ul
        aria-labelledby={labelId}
        className="flex flex-wrap items-center"
      >
        {LOCALES.filter((other) => other !== locale).map((other) => (
          <li
            key={other}
            className="not-last:after:mx-1.5 not-last:after:content-['·']"
          >
            <a
              href={resumePath(other)}
              download={resumeFileName(other)}
              hrefLang={HTML_LANG[other]}
              lang={HTML_LANG[other]}
              className={cn(
                "rounded-sm font-medium text-foreground underline underline-offset-4",
                FOCUS_RING
              )}
            >
              {t(`language.${other}`)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Body of the resume dialog (Stitch "Resume Modal", desktop dark and mobile
 * light): the file name, copy and download actions, and the PDF embedded with
 * `<object>` (MASTERPLAN 4.6). Browsers that cannot embed PDFs (most mobile
 * ones) render the object's children: the link to open it in a new tab.
 */
export function ResumeViewer(): React.JSX.Element {
  const t = useTranslations("UI.resume");
  const locale = useLocale();
  const path = resumePath(locale);
  const fileName = resumeFileName(locale);

  const copy = (
    <CopyButton
      variant="outline"
      getText={() => new URL(path, window.location.origin).href}
      label={t("copyLink")}
      copiedLabel={t("copied")}
      failedLabel={t("copyFailed")}
    />
  );
  const download = (
    <a
      href={path}
      download={fileName}
      className={buttonVariants()}
    >
      {t("download")}
    </a>
  );

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border py-3 pr-14 pl-4 sm:pl-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <FileText
            aria-hidden
            className="size-5"
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <DialogTitle className="truncate text-base font-semibold">
            {fileName}
          </DialogTitle>
          <Badge variant="secondary">{t("fileType")}</Badge>
          <DialogDescription className="sr-only">
            {t("description")}
          </DialogDescription>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          {copy}
          {download}
        </div>
      </header>
      <div className="relative min-h-0 flex-1 bg-muted p-3 sm:p-6">
        {/* Placeholder under the object; the PDF paints over it once loaded. */}
        <div
          aria-hidden
          className="absolute inset-3 flex flex-col gap-3 rounded-lg bg-background p-6 sm:inset-6"
        >
          {SKELETON_LINES.map((width) => (
            <Skeleton
              key={width}
              className={cn("h-3", width)}
            />
          ))}
        </div>
        <object
          data={path}
          type="application/pdf"
          title={t("preview")}
          aria-label={t("preview")}
          className="relative size-full rounded-lg"
        >
          <div className="relative flex size-full items-center justify-center rounded-lg bg-background p-6 text-center">
            <OpenResumeLink />
          </div>
        </object>
      </div>
      <footer className="flex flex-col gap-3 border-t border-border p-4 sm:px-5">
        <OpenResumeLink className="hidden sm:flex" />
        <OtherResumeLanguages />
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          {copy}
          {download}
        </div>
      </footer>
    </>
  );
}
