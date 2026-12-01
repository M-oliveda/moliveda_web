"use client";

import { useTranslations } from "next-intl";

import { StatusMessage } from "@/components/layout/status-message";
import { Button } from "@/components/ui/button";
import { readErrorDigest } from "@/lib/error-digest";

export type LocaleErrorProps = Readonly<{
  error: unknown;
  retry: () => void;
}>;

/**
 * Error boundary of the locale pages, inside the shell. It shows the digest
 * that matches the server log, never the error message (MASTERPLAN 4.2).
 */
export default function LocaleError({
  error,
  retry,
}: LocaleErrorProps): React.JSX.Element {
  const t = useTranslations("UI.error");
  const digest = readErrorDigest(error);

  return (
    <StatusMessage
      title={t("title")}
      description={t("description")}
    >
      {digest === undefined ? null : (
        <p className="font-mono text-xs text-muted-foreground">
          {t("reference", { digest })}
        </p>
      )}
      <Button
        onClick={() => {
          retry();
        }}
      >
        {t("retry")}
      </Button>
    </StatusMessage>
  );
}
