import { setRequestLocale } from "next-intl/server";

import { ExperiencePage } from "@/components/pages/experience-page";
import { toAppLocale } from "@/i18n/locale-param";

export default async function ExperienceRoute({
  params,
}: PageProps<"/[locale]/experience">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <ExperiencePage />;
}
