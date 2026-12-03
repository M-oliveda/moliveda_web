import { setRequestLocale } from "next-intl/server";

import { buildProfilePage, JsonLd } from "@/components/layout/structured-data";
import { AboutPage } from "@/components/pages/about-page";
import { toAppLocale } from "@/i18n/locale-param";
import { buildPageMetadata, getSiteUrl } from "@/i18n/seo";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  return buildPageMetadata(toAppLocale((await params).locale), "about");
}

export default async function AboutRoute({
  params,
}: PageProps<"/[locale]">): Promise<React.JSX.Element> {
  const locale = toAppLocale((await params).locale);
  setRequestLocale(locale);
  return (
    <>
      <JsonLd data={await buildProfilePage(locale, getSiteUrl())} />
      <AboutPage />
    </>
  );
}
