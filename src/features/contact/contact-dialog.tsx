"use client";

import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { lazy } from "react";

import { LazyDialogTrigger } from "@/components/layout/lazy-dialog-trigger";
import type { ILazyDialogProps } from "@/components/layout/lazy-dialog-trigger";
import { LINKEDIN_URL } from "@/components/layout/site-links";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

import type { VariantProps } from "class-variance-authority";

/** The dialog, the form and Base UI's dialog runtime load on first use. */
export async function loadContactModal(): Promise<{
  default: (props: ILazyDialogProps) => React.JSX.Element;
}> {
  const { ContactModal } = await import("@/features/contact/contact-modal");
  return { default: ContactModal };
}

const LazyContactModal = lazy(loadContactModal);

export type ContactDialogProps = Readonly<
  VariantProps<typeof buttonVariants> & {
    className?: string;
    /** Icon button with an accessible name (Stitch profile card). */
    iconOnly?: boolean;
  }
>;

/**
 * "Contact Me" (Stitch top bar, profile card, skills and privacy pages).
 * Without JavaScript it is a link to the LinkedIn profile, because the form
 * needs JavaScript (Turnstile).
 */
export function ContactDialog({
  variant,
  size,
  className,
  iconOnly = false,
}: ContactDialogProps): React.JSX.Element {
  const t = useTranslations("UI.contact");

  return (
    <LazyDialogTrigger
      name="Contact dialog"
      dialog={LazyContactModal}
      preload={loadContactModal}
      href={LINKEDIN_URL}
      aria-label={iconOnly ? t("iconTrigger") : undefined}
      className={cn(
        buttonVariants({ variant, size: iconOnly ? "icon" : size }),
        className
      )}
    >
      {iconOnly ? <Mail aria-hidden /> : t("trigger")}
    </LazyDialogTrigger>
  );
}
