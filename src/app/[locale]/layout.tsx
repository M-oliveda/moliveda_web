import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { spaceGrotesk } from "@/app/fonts";
import { Providers } from "@/components/layout/providers";
import { SiteShell } from "@/components/layout/site-shell";
import { toAppLocale } from "@/i18n/locale-param";
import { HTML_LANG, LOCALES } from "@/i18n/routing";
import { getCopyrightYear } from "@/lib/copyright-year";

import type { Metadata } from "next";

import "../globals.css";

// Root layout. Every locale is prerendered; Cache Components needs at least one
// value per root param (next/root-params docs).
export function generateStaticParams(): { locale: string }[] {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = toAppLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">): Promise<React.JSX.Element> {
  const locale = toAppLocale((await params).locale);
  setRequestLocale(locale);
  const year = await getCopyrightYear();

  // `suppressHydrationWarning`: next-themes sets the theme class before React
  // hydrates (next-themes docs).
  return (
    <html
      lang={HTML_LANG[locale]}
      className={spaceGrotesk.variable}
      suppressHydrationWarning
    >
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider>
          <Providers>
            <SiteShell year={year}>{children}</SiteShell>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
