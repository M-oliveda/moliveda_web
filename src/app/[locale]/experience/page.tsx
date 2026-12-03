import { setRequestLocale } from "next-intl/server";

import { ExperiencePage } from "@/components/pages/experience-page";
import { toAppLocale } from "@/i18n/locale-param";
import { buildPageMetadata } from "@/i18n/seo";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/experience">): Promise<Metadata> {
  return buildPageMetadata(toAppLocale((await params).locale), "experience");
}

export default async function ExperienceRoute({
  params,
}: PageProps<"/[locale]/experience">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <ExperiencePage />;
}
