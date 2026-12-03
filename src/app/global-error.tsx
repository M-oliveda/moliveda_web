"use client";

import { createTranslator } from "next-intl";

import { spaceGrotesk } from "@/app/fonts";
import { StatusMessage } from "@/components/layout/status-message";
import { Button } from "@/components/ui/button";
import { DEFAULT_LOCALE, HTML_LANG } from "@/i18n/routing";
import { readErrorDigest } from "@/lib/error-digest";

import metadata from "../../messages/en/metadata.json";
import ui from "../../messages/en/ui.json";

import "./globals.css";

export type GlobalErrorProps = Readonly<{
  error: unknown;
  retry: () => void;
}>;

// The root layout failed, so no locale or message provider exists here; the
// page renders its own document in the default locale (Next.js docs,
// `global-error.js`).
const t = createTranslator({
  locale: DEFAULT_LOCALE,
  messages: { UI: ui, Metadata: metadata },
  namespace: "UI.error",
});

export default function GlobalError({
  error,
  retry,
}: GlobalErrorProps): React.JSX.Element {
  const digest = readErrorDigest(error);

  return (
    <html
      lang={HTML_LANG[DEFAULT_LOCALE]}
      className={spaceGrotesk.variable}
    >
      <body className="min-h-dvh antialiased">
        <title>{t("title")}</title>
        <main
          id="main"
          className="mx-auto max-w-2xl px-4 sm:px-6"
        >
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
        </main>
      </body>
    </html>
  );
}
