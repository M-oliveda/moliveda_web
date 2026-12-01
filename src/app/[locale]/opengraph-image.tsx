import { ImageResponse } from "next/og";

import { OG_SIZE, OgCard } from "@/components/layout/og-card";
import { toAppLocale } from "@/i18n/locale-param";
import { loadOgTexts } from "@/i18n/og-texts";
import { DEFAULT_LOCALE, isAppLocale } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";
import { getSiteUrl } from "@/i18n/seo";
import { loadOgFonts } from "@/lib/fonts/og-fonts";

// One card per locale (MASTERPLAN 4.9), with its alt text translated.
export const contentType = "image/png";

export async function generateImageMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<
  { id: string; alt: string; size: typeof OG_SIZE; contentType: string }[]
> {
  // The build also asks for the `[locale]` fallback shell, which has no real
  // locale; its alt text is the default locale's.
  const { locale: value } = await params;
  const locale = isAppLocale(value) ? value : DEFAULT_LOCALE;
  const { alt } = await loadOgTexts(locale, getSiteUrl());
  return [{ id: "card", alt, size: OG_SIZE, contentType }];
}

// Cached so the card is rendered once per locale (Cache Components; the font
// files are read from disk).
async function renderCard(locale: AppLocale): Promise<Uint8Array<ArrayBuffer>> {
  "use cache";
  const [texts, fonts] = await Promise.all([
    loadOgTexts(locale, getSiteUrl()),
    loadOgFonts(),
  ]);
  const image = new ImageResponse(<OgCard {...texts} />, {
    ...OG_SIZE,
    fonts,
  });
  return new Uint8Array(await image.arrayBuffer());
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Response> {
  const png = await renderCard(toAppLocale((await params).locale));
  return new Response(png, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control":
        "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
