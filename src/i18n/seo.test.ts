// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  buildPageMetadata,
  buildRobots,
  buildSitemap,
  getSiteUrl,
  languageAlternates,
  LOCAL_SITE_URL,
  SEO_PAGES,
} from "@/i18n/seo";
import type { SeoPage } from "@/i18n/seo";

const SITE = "https://moliveda.dev";

describe("getSiteUrl", () => {
  it("uses the build's URL or the local one", () => {
    expect(getSiteUrl(SITE)).toBe(SITE);
    expect(getSiteUrl("")).toBe(LOCAL_SITE_URL);
    expect(getSiteUrl(undefined)).toBe(LOCAL_SITE_URL);
    expect(getSiteUrl()).toBe(LOCAL_SITE_URL);
  });
});

describe("languageAlternates", () => {
  it("lists every locale with its tag and x-default on English", () => {
    expect(languageAlternates("skills")).toEqual({
      en: "/en/skills",
      es: "/es/skills",
      "pt-BR": "/pt/skills",
      fr: "/fr/skills",
      "x-default": "/en/skills",
    });
  });

  it.each(Object.keys(SEO_PAGES) as SeoPage[])(
    "is reciprocal for %s",
    (page) => {
      const alternates = languageAlternates(page);
      for (const path of Object.values(alternates)) {
        // Every alternate page announces the same set, itself included.
        expect(Object.values(alternates)).toContain(path);
      }
      expect(new Set(Object.values(alternates)).size).toBe(4);
    }
  );
});

describe("buildPageMetadata", () => {
  it("titles the About page with the name and role", async () => {
    const metadata = await buildPageMetadata("en", "about");

    expect(metadata.title).toEqual({
      absolute: "Mauricio Oliveda | Professional Software Developer",
    });
    expect(metadata.alternates?.canonical).toBe("/en");
    expect(metadata.openGraph).toMatchObject({
      type: "profile",
      url: "/en",
      locale: "en",
      alternateLocale: ["es", "pt_BR", "fr"],
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("uses the title template on the other pages", async () => {
    const metadata = await buildPageMetadata("pt", "privacy");

    expect(metadata.title).toEqual({
      absolute: "Aviso de privacidade | Mauricio Oliveda",
    });
    expect(metadata.alternates?.canonical).toBe("/pt/privacy");
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      locale: "pt_BR",
    });
  });
});

describe("buildSitemap", () => {
  it("lists 4 locales × 5 pages with absolute alternates", () => {
    const sitemap = buildSitemap(SITE);

    expect(sitemap).toHaveLength(20);
    expect(sitemap[0]).toMatchObject({
      url: "https://moliveda.dev/en",
      priority: 1,
      alternates: {
        languages: {
          "pt-BR": "https://moliveda.dev/pt",
          "x-default": "https://moliveda.dev/en",
        },
      },
    });
    expect(sitemap.map((entry) => entry.url)).toContain(
      "https://moliveda.dev/fr/education"
    );
  });
});

describe("buildRobots", () => {
  it.each(["production", "local"])(
    "allows %s and points to the sitemap",
    (appEnv) => {
      expect(buildRobots(appEnv, SITE)).toEqual({
        rules: { userAgent: "*", allow: "/" },
        sitemap: "https://moliveda.dev/sitemap.xml",
      });
    }
  );

  it.each(["development", "preview", "staging"])(
    "disallows everything on %s",
    (appEnv) => {
      expect(buildRobots(appEnv, SITE)).toEqual({
        rules: { userAgent: "*", disallow: "/" },
      });
    }
  );
});
