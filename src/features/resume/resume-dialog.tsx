"use client";

import { Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { lazy } from "react";

import { LazyDialogTrigger } from "@/components/layout/lazy-dialog-trigger";
import type { ILazyDialogProps } from "@/components/layout/lazy-dialog-trigger";
import { resumeFileName, resumePath } from "@/features/resume/resume-files";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

import type { VariantProps } from "class-variance-authority";

/** The dialog, the viewer and Base UI's dialog runtime load on first use. */
export async function loadResumeModal(): Promise<{
  default: (props: ILazyDialogProps) => React.JSX.Element;
}> {
  const { ResumeModal } = await import("@/features/resume/resume-modal");
  return { default: ResumeModal };
}

const LazyResumeModal = lazy(loadResumeModal);

export type ResumeDialogProps = Readonly<
  VariantProps<typeof buttonVariants> & {
    className?: string;
  }
>;

/**
 * "Download CV" (Stitch profile card). Without JavaScript it is a plain link
 * that downloads the PDF of the current locale; with JavaScript it opens the
 * resume dialog instead.
 */
export function ResumeDialog({
  variant,
  size,
  className,
}: ResumeDialogProps): React.JSX.Element {
  const t = useTranslations("UI.resume");
  const locale = useLocale();

  return (
    <LazyDialogTrigger
      name="Resume dialog"
      dialog={LazyResumeModal}
      preload={loadResumeModal}
      href={resumePath(locale)}
      download={resumeFileName(locale)}
      className={cn(buttonVariants({ variant, size }), className)}
    >
      <Download aria-hidden />
      {t("trigger")}
    </LazyDialogTrigger>
  );
}
