import { setRequestLocale } from "next-intl/server";

import { EducationPage } from "@/components/pages/education-page";
import { toAppLocale } from "@/i18n/locale-param";
import { buildPageMetadata } from "@/i18n/seo";

import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/education">): Promise<Metadata> {
  return buildPageMetadata(toAppLocale((await params).locale), "education");
}

export default async function EducationRoute({
  params,
}: PageProps<"/[locale]/education">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <EducationPage />;
}
