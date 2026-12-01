"use client";

import { useTranslations } from "next-intl";

import { ErrorBoundary } from "@/components/layout/error-boundary";
import type { ILazyDialogProps } from "@/components/layout/lazy-dialog-trigger";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { OpenResumeLink, ResumeViewer } from "@/features/resume/resume-viewer";

/**
 * The resume dialog (Stitch "Resume Modal"), loaded on first use by
 * `ResumeDialog`. The popup mounts only while open, so the PDF is fetched only
 * when the visitor asks for it.
 */
export function ResumeModal({
  open,
  onOpenChange,
  finalFocus,
}: ILazyDialogProps): React.JSX.Element {
  const t = useTranslations("UI.resume");

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        closeLabel={t("close")}
        finalFocus={finalFocus}
        className="flex h-dvh max-h-dvh w-full max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-[90dvh] sm:max-w-5xl sm:rounded-2xl"
      >
        <ErrorBoundary
          name="Resume preview"
          fallback={
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
              <DialogTitle className="text-base font-semibold">
                {t("error")}
              </DialogTitle>
              <OpenResumeLink />
            </div>
          }
        >
          <ResumeViewer />
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}
