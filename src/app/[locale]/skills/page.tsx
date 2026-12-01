import { setRequestLocale } from "next-intl/server";

import { SkillsPage } from "@/components/pages/skills-page";
import { toAppLocale } from "@/i18n/locale-param";
import { buildPageMetadata } from "@/i18n/seo";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/skills">): Promise<Metadata> {
  return buildPageMetadata(toAppLocale((await params).locale), "skills");
}

export default async function SkillsRoute({
  params,
}: PageProps<"/[locale]/skills">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <SkillsPage />;
}
