import "server-only";

import path from "node:path";

/**
 * Static Space Grotesk files (OFL-1.1, `@fontsource/space-grotesk`) for the
 * renderers that cannot use `next/font`: the resume PDF (react-pdf does not
 * support variable fonts) and the Open Graph images. The `latin` subset covers
 * every character the four locales use (ç, ã, õ, é, è, ê, à, ñ, œ, «», –).
 *
 * `next.config.ts` adds these files to the standalone output
 * (`outputFileTracingIncludes`), so the paths resolve in the runner image.
 */
export const SPACE_GROTESK_WEIGHTS = [400, 500, 700] as const;

export type SpaceGroteskWeight = (typeof SPACE_GROTESK_WEIGHTS)[number];

export const SPACE_GROTESK_DIR = "node_modules/@fontsource/space-grotesk/files";

/** Absolute path of the WOFF file for `weight`. */
export function spaceGroteskFile(weight: SpaceGroteskWeight): string {
  return path.join(
    process.cwd(),
    SPACE_GROTESK_DIR,
    `space-grotesk-latin-${String(weight)}-normal.woff`
  );
}
