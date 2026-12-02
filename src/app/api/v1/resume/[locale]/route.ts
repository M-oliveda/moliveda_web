import {
  renderResumePdf,
  resumeHeaders,
} from "@/features/resume/render-resume";
import { toAppLocale } from "@/i18n/locale-param";
import { LOCALES } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";

// One PDF per locale, generated at build time (Next.js docs,
// "generateStaticParams" with Route Handlers). `dynamicParams` is not allowed
// with Cache Components; `toAppLocale` answers 404 for other values.
export function generateStaticParams(): { locale: string }[] {
  return LOCALES.map((locale) => ({ locale }));
}

// Cached so the prerender keeps the bytes (Cache Components); the PDF only
// changes with the content, which changes with a new build.
async function getResumePdf(
  locale: AppLocale
): Promise<Uint8Array<ArrayBuffer>> {
  "use cache";
  return renderResumePdf(locale);
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/v1/resume/[locale]">
): Promise<Response> {
  const locale = toAppLocale((await params).locale);
  const pdf = await getResumePdf(locale);
  return new Response(pdf, { headers: resumeHeaders(locale, pdf.byteLength) });
}
