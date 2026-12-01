import "server-only";

import { renderToBuffer } from "@react-pdf/renderer";

import {
  registerResumeFonts,
  ResumeDocument,
} from "@/features/resume/resume-document";
import { resumeFileName } from "@/features/resume/resume-files";
import { buildResumeModel } from "@/features/resume/resume-model";
import type { AppLocale } from "@/i18n/routing";

/** Renders the resume PDF of `locale`. */
export async function renderResumePdf(
  locale: AppLocale
): Promise<Uint8Array<ArrayBuffer>> {
  registerResumeFonts();
  const model = await buildResumeModel(locale);
  const buffer = await renderToBuffer(<ResumeDocument model={model} />);
  return new Uint8Array(buffer);
}

/**
 * Response headers of the PDF. `inline` so the dialog can preview it; the
 * download button sets the `download` attribute. Public pages are cached by
 * Cloudflare like the HTML (MASTERPLAN 4.9).
 */
export function resumeHeaders(locale: AppLocale, byteLength: number): Headers {
  return new Headers({
    "Content-Type": "application/pdf",
    "Content-Length": String(byteLength),
    "Content-Disposition": `inline; filename="${resumeFileName(locale)}"`,
    "Cache-Control":
      "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    "X-Content-Type-Options": "nosniff",
  });
}
