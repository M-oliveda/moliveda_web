import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { spaceGrotesk } from "@/app/fonts";
import {
  CloudflareAnalytics,
  getBeaconToken,
} from "@/components/layout/cloudflare-analytics";
import { Providers } from "@/components/layout/providers";
import { SiteShell } from "@/components/layout/site-shell";
import { toAppLocale } from "@/i18n/locale-param";
import { pickClientMessages } from "@/i18n/messages";
import { HTML_LANG, LOCALES } from "@/i18n/routing";
import { getSiteUrl } from "@/i18n/seo";
import { getCopyrightYear } from "@/lib/copyright-year";

import type { Metadata } from "next";

import "../globals.css";

// Root layout. Every locale is prerendered; Cache Components needs at least one
// value per root param (next/root-params docs).
export function generateStaticParams(): { locale: string }[] {
  return LOCALES.map((locale) => ({ locale }));
}

// Defaults for every page; each page adds its own title, canonical URL and
// alternates (src/i18n/seo.ts).
export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = toAppLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    metadataBase: new URL(getSiteUrl()),
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">): Promise<React.JSX.Element> {
  const locale = toAppLocale((await params).locale);
  setRequestLocale(locale);
  const year = await getCopyrightYear();
  // Client Components get the UI strings only; the content stays on the server.
  const messages = pickClientMessages(await getMessages());

  // `suppressHydrationWarning`: next-themes sets the theme class before React
  // hydrates (next-themes docs).
  return (
    <html
      lang={HTML_LANG[locale]}
      className={spaceGrotesk.variable}
      suppressHydrationWarning
    >
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SiteShell year={year}>{children}</SiteShell>
          </Providers>
        </NextIntlClientProvider>
        <CloudflareAnalytics token={getBeaconToken()} />
      </body>
    </html>
  );
}
