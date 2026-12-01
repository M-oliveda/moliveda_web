"use client";

import { useTranslations } from "next-intl";

import type { ILazyDialogProps } from "@/components/layout/lazy-dialog-trigger";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContactForm } from "@/features/contact/contact-form";

/**
 * The contact dialog (Stitch "Contact Modal"), loaded on first use by
 * `ContactDialog` together with the form, React Hook Form and the schemas.
 */
export function ContactModal({
  open,
  onOpenChange,
  finalFocus,
}: ILazyDialogProps): React.JSX.Element {
  const t = useTranslations("UI.contact");

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        closeLabel={t("close")}
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-6 sm:max-w-lg"
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="text-2xl font-semibold">
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-base">
            {t("description")}
          </DialogDescription>
        </DialogHeader>
        <ContactForm
          onNavigate={() => {
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
