import { createTranslator } from "next-intl";

import { loadMessages } from "@/i18n/messages";
import { DEFAULT_LOCALE, HTML_LANG, LOCALES } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";

import type { Metadata, MetadataRoute } from "next";

/** The pages search engines see, with their path after the locale. */
export const SEO_PAGES = {
  about: "",
  experience: "/experience",
  education: "/education",
  skills: "/skills",
  privacy: "/privacy",
} as const;

export type SeoPage = keyof typeof SEO_PAGES;

/** Used when a build has no `NEXT_PUBLIC_SITE_URL` (local runs and CI). */
export const LOCAL_SITE_URL = "http://localhost:3000";

/** The canonical base URL, inlined at build time (MASTERPLAN 4.7). */
export function getSiteUrl(
  value: string | undefined = process.env.NEXT_PUBLIC_SITE_URL
): string {
  return value === undefined || value === "" ? LOCAL_SITE_URL : value;
}

/** Path of `page` in `locale`, for example `/pt/skills`. */
export function localizedPath(locale: AppLocale, page: SeoPage): string {
  return `/${locale}${SEO_PAGES[page]}`;
}

/**
 * `hreflang` alternates (MASTERPLAN 4.1): one per locale with its language
 * tag (`pt-BR` for Portuguese, A2) and `x-default` on English. Every page
 * lists the same set, so the alternates are reciprocal.
 */
export function languageAlternates(page: SeoPage): Record<string, string> {
  return {
    ...Object.fromEntries(
      LOCALES.map((locale) => [HTML_LANG[locale], localizedPath(locale, page)])
    ),
    "x-default": localizedPath(DEFAULT_LOCALE, page),
  };
}

/** Title, description, canonical, alternates and Open Graph of a page. */
export async function buildPageMetadata(
  locale: AppLocale,
  page: SeoPage
): Promise<Metadata> {
  const t = createTranslator({
    locale,
    messages: await loadMessages(locale),
    namespace: "Metadata",
  });
  const title =
    page === "about"
      ? t("pages.about.title")
      : t("titleTemplate", { page: t(`pages.${page}.title`) });
  const description = t(`pages.${page}.description`);
  const path = localizedPath(locale, page);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, languages: languageAlternates(page) },
    openGraph: {
      type: page === "about" ? "profile" : "website",
      url: path,
      title,
      description,
      siteName: t("title"),
      locale: HTML_LANG[locale].replace("-", "_"),
      alternateLocale: LOCALES.filter((other) => other !== locale).map(
        (other) => HTML_LANG[other].replace("-", "_")
      ),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Every page in every locale, with its alternates (4 × 5 entries). */
export function buildSitemap(siteUrl: string): MetadataRoute.Sitemap {
  const absolute = (path: string): string => new URL(path, siteUrl).href;
  return LOCALES.flatMap((locale) =>
    (Object.keys(SEO_PAGES) as SeoPage[]).map((page) => ({
      url: absolute(localizedPath(locale, page)),
      changeFrequency: "monthly" as const,
      priority: page === "about" ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(languageAlternates(page)).map(([tag, path]) => [
            tag,
            absolute(path),
          ])
        ),
      },
    }))
  );
}

/**
 * `robots.txt` (MASTERPLAN 4.8): the deployed non-production environments
 * disallow everything; production (and local runs, which are never public)
 * allow everything and point to the sitemap.
 */
export function buildRobots(
  appEnv: string,
  siteUrl: string
): MetadataRoute.Robots {
  if (appEnv !== "production" && appEnv !== "local") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
