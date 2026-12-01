import { useTranslations } from "next-intl";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

/** Education (Stitch "Education"): header; the programs arrive in Phase 5. */
export function EducationPage(): React.JSX.Element {
  const t = useTranslations("UI.pages.education");

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
      />
      <PlaceholderCard />
    </>
  );
}
