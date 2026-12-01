import { setRequestLocale } from "next-intl/server";

import { AboutPage } from "@/components/pages/about-page";
import { toAppLocale } from "@/i18n/locale-param";

export default async function AboutRoute({
  params,
}: PageProps<"/[locale]">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <AboutPage />;
}
