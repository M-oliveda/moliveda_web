import type { AppLocale } from "@/i18n/routing";

/**
 * Where each locale's resume is served and the file name it downloads as
 * (MASTERPLAN 4.6). The PDF is generated from the content by
 * `GET /api/v1/resume/{locale}`.
 */
export function resumePath(locale: AppLocale): string {
  return `/api/v1/resume/${locale}`;
}

export function resumeFileName(locale: AppLocale): string {
  return `Mauricio_Oliveda_Resume_${locale}.pdf`;
}
