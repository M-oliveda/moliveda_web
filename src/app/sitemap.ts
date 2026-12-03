import { buildSitemap, getSiteUrl } from "@/i18n/seo";

import type { MetadataRoute } from "next";

// Every page in every locale (MASTERPLAN 4.9); built in src/i18n/seo.ts.
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(getSiteUrl());
}
