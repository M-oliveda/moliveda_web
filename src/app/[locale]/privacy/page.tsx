import { setRequestLocale } from "next-intl/server";

import { PrivacyPage } from "@/components/pages/privacy-page";
import { toAppLocale } from "@/i18n/locale-param";
import { buildPageMetadata } from "@/i18n/seo";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  return buildPageMetadata(toAppLocale((await params).locale), "privacy");
}

export default async function PrivacyRoute({
  params,
}: PageProps<"/[locale]/privacy">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <PrivacyPage />;
}
