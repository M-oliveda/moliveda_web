import { useTranslations } from "next-intl";

import { StatusMessage } from "@/components/layout/status-message";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/lib/button-variants";

/** Localized 404 inside the site shell (next-intl docs, "Error files"). */
export default function LocaleNotFound(): React.JSX.Element {
  const t = useTranslations("UI.notFound");

  return (
    <StatusMessage
      title={t("title")}
      description={t("description")}
    >
      <Link
        href="/"
        className={buttonVariants()}
      >
        {t("home")}
      </Link>
    </StatusMessage>
  );
}
