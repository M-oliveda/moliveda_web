import createNextIntlPlugin from "next-intl/plugin";

import { securityHeaderRules } from "./src/lib/security-headers";

import type { NextConfig } from "next";

// Finds the request config at src/i18n/request.ts (next-intl docs, "routing/setup").
const withNextIntl = createNextIntlPlugin();

const SPACE_GROTESK_FILES =
  "./node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-{400,500,700}-normal.woff";

const nextConfig: NextConfig = {
  // The runner image ships only the traced files (Dockerfile `runner` stage).
  output: "standalone",
  // Static Space Grotesk files read at run time by the resume PDF and the
  // Open Graph images (src/lib/fonts/space-grotesk-files.ts); file tracing
  // cannot see paths built from `process.cwd()`.
  outputFileTracingIncludes: {
    "/api/v1/resume/[locale]": [SPACE_GROTESK_FILES],
    "/[locale]/opengraph-image/[__metadata_id__]": [SPACE_GROTESK_FILES],
  },
  poweredByHeader: false,
  // Security headers per environment (MASTERPLAN 4.8): `APP_ENV` is a build
  // argument, so each image carries its own policy.
  headers() {
    return Promise.resolve(
      securityHeaderRules({
        appEnv: process.env.APP_ENV ?? "local",
        dev: process.env.NODE_ENV === "development",
      })
    );
  },
  // AGENTS.md is maintained by hand; stop `next dev` from rewriting it.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The root layout is under `[locale]`, so paths outside a locale need
    // src/app/global-not-found.tsx (experimental in Next.js 16).
    globalNotFound: true,
  },
  // Next.js 16 only serves the qualities listed here; add each one the site uses.
  images: {
    qualities: [75],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
