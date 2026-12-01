import { setRequestLocale } from "next-intl/server";

import { EducationPage } from "@/components/pages/education-page";
import { toAppLocale } from "@/i18n/locale-param";

export default async function EducationRoute({
  params,
}: PageProps<"/[locale]/education">): Promise<React.JSX.Element> {
  setRequestLocale(toAppLocale((await params).locale));
  return <EducationPage />;
}
