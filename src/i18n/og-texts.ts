import { createTranslator } from "next-intl";

import { loadMessages } from "@/i18n/messages";
import { LOCALES } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";

/** The texts of the Open Graph card of one locale. */
export interface IOgTexts {
  readonly alt: string;
  readonly name: string;
  readonly title: string;
  readonly badge: string;
  readonly site: string;
  readonly locales: string;
}

/** Card texts from the `UI` and `Metadata` namespaces. */
export async function loadOgTexts(
  locale: AppLocale,
  siteUrl: string
): Promise<IOgTexts> {
  const messages = await loadMessages(locale);
  const t = createTranslator({ locale, messages });
  return {
    alt: t("Metadata.ogAlt"),
    name: t("UI.profile.name"),
    title: t("UI.profile.title"),
    badge: t("UI.profile.openToRemote"),
    site: new URL(siteUrl).host,
    locales: LOCALES.map((code) => code.toUpperCase()).join(" · "),
  };
}
