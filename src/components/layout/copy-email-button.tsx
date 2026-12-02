"use client";

import { useTranslations } from "next-intl";

import { CopyButton } from "@/components/layout/copy-button";
import type { CopyButtonProps } from "@/components/layout/copy-button";
import { getContactEmail } from "@/components/layout/site-links";

export type CopyEmailButtonProps = Readonly<
  Omit<CopyButtonProps, "getText" | "label" | "copiedLabel" | "failedLabel">
>;

/**
 * "Copy email" (D17): the address is joined in the browser at click time, so
 * Server Components can place the button without the address in the HTML.
 */
export function CopyEmailButton(
  props: CopyEmailButtonProps
): React.JSX.Element {
  const t = useTranslations("UI.contact");
  return (
    <CopyButton
      {...props}
      getText={getContactEmail}
      label={t("copyEmail")}
      copiedLabel={t("emailCopied")}
      failedLabel={t("copyFailed")}
    />
  );
}
