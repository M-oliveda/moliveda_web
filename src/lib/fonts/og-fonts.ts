import "server-only";

import { readFile } from "node:fs/promises";

import {
  SPACE_GROTESK_WEIGHTS,
  spaceGroteskFile,
} from "@/lib/fonts/space-grotesk-files";

/** A font as `next/og` takes it (WOFF and TTF are supported, not WOFF2). */
export interface IOgFont {
  readonly name: string;
  readonly data: Buffer;
  readonly weight: (typeof SPACE_GROTESK_WEIGHTS)[number];
  readonly style: "normal";
}

/** The static Space Grotesk weights, read from disk. */
export async function loadOgFonts(): Promise<IOgFont[]> {
  return Promise.all(
    SPACE_GROTESK_WEIGHTS.map(async (weight) => ({
      name: "Space Grotesk",
      data: await readFile(spaceGroteskFile(weight)),
      weight,
      style: "normal" as const,
    }))
  );
}
