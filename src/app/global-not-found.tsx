import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { spaceGrotesk } from "@/app/fonts";
import { StatusMessage } from "@/components/layout/status-message";
import { DEFAULT_LOCALE, HTML_LANG } from "@/i18n/routing";
import { buttonVariants } from "@/lib/button-variants";

import type { Metadata } from "next";

import "./globals.css";

// 404 for paths outside a locale (`experimental.globalNotFound`): the root
// layout lives under `[locale]`, so this page renders its own document. No
// locale is known here, so it uses the default one; `/` negotiates again.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({
    locale: DEFAULT_LOCALE,
    namespace: "UI.notFound",
  });
  return { title: t("title") };
}

export default async function GlobalNotFound(): Promise<React.JSX.Element> {
  const t = await getTranslations({
    locale: DEFAULT_LOCALE,
    namespace: "UI.notFound",
  });

  return (
    <html
      lang={HTML_LANG[DEFAULT_LOCALE]}
      className={spaceGrotesk.variable}
    >
      <body className="min-h-dvh antialiased">
        <main
          id="main"
          className="mx-auto max-w-2xl px-4 sm:px-6"
        >
          <StatusMessage
            title={t("title")}
            description={t("description")}
          >
            <Link
              href="/"
              className={buttonVariants()}
            >
              {t("home")}
            </Link>
          </StatusMessage>
        </main>
      </body>
    </html>
  );
}
