import { setRequestLocale } from "next-intl/server";

import { SkillsPage } from "@/components/pages/skills-page";
import { toAppLocale } from "@/i18n/locale-param";

export default async function SkillsRoute({
  params,
}: PageProps<"/[locale]/skills">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <SkillsPage />;
}
