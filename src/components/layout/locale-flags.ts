import brFlag from "flag-icons/flags/4x3/br.svg";
import esFlag from "flag-icons/flags/4x3/es.svg";
import frFlag from "flag-icons/flags/4x3/fr.svg";
import usFlag from "flag-icons/flags/4x3/us.svg";

import type { AppLocale } from "@/i18n/routing";

/**
 * URL of the flag shown next to each locale code in the language switcher
 * (owner's choice: US for English, Brazil for Portuguese). Only these four
 * files from flag-icons ship; its stylesheet would bundle every flag.
 */
export const LOCALE_FLAGS: Readonly<Record<AppLocale, string>> = {
  en: usFlag,
  es: esFlag,
  pt: brFlag,
  fr: frFlag,
};
