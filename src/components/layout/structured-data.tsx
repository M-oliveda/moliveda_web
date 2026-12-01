import { createTranslator } from "next-intl";

import {
  GITHUB_URL,
  LINKEDIN_URL,
  PROFILE_IMAGE_SRC,
} from "@/components/layout/site-links";
import { loadContent } from "@/i18n/content";
import { loadMessages } from "@/i18n/messages";
import { HTML_LANG } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";

/**
 * Structured data of the About page (MASTERPLAN 4.9): a schema.org
 * `ProfilePage` whose main entity is the owner as a `Person`, built from the
 * same content as the pages.
 */
export async function buildProfilePage(
  locale: AppLocale,
  siteUrl: string
): Promise<Record<string, unknown>> {
  const [messages, content] = await Promise.all([
    loadMessages(locale),
    loadContent(locale),
  ]);
  const t = createTranslator({ locale, messages, namespace: "UI.profile" });
  const pageUrl = new URL(`/${locale}`, siteUrl).href;

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: pageUrl,
    inLanguage: HTML_LANG[locale],
    mainEntity: {
      "@type": "Person",
      name: t("name"),
      jobTitle: t("title"),
      description: content.profile.summary,
      url: pageUrl,
      image: new URL(PROFILE_IMAGE_SRC, siteUrl).href,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Uruguaiana",
        addressCountry: "BR",
      },
      sameAs: [LINKEDIN_URL, GITHUB_URL],
      knowsAbout: Object.values(content.profile.keySkills).map(
        (skill) => skill.name
      ),
      knowsLanguage: Object.values(content.skills.spoken.items).map(
        (language) => ({ "@type": "Language", name: language.name })
      ),
      alumniOf: Object.values(content.education.institutions).map(
        (institution) => ({
          "@type": "EducationalOrganization",
          name: institution.name,
          ...(institution.url === undefined ? {} : { url: institution.url }),
        })
      ),
    },
  };
}

/** Serializes for a `<script>` element: `<` cannot close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

export type JsonLdProps = Readonly<{
  data: unknown;
}>;

/**
 * A JSON-LD block. Browsers do not run `application/ld+json`, so the CSP does
 * not apply to it.
 */
export function JsonLd({ data }: JsonLdProps): React.JSX.Element {
  return (
    <script
      type="application/ld+json"
      // Serialized data, escaped above; not markup.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
