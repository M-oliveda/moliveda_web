// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Reads the theme tokens from src/app/globals.css and checks the WCAG 2.2
 * contrast of the pairs the site draws (MASTERPLAN 2.4): text at least 4.5:1,
 * the focus ring at least 3:1 against the surfaces it is drawn on.
 */
const CSS = readFileSync(
  new URL("../src/app/globals.css", import.meta.url),
  "utf8"
);

type Tokens = ReadonlyMap<string, string>;

function readBlock(selector: string): Tokens {
  const start = CSS.indexOf(`${selector} {`);
  const body = CSS.slice(start, CSS.indexOf("}", start));
  const tokens = new Map<string, string>();
  for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    if (name !== undefined && value !== undefined) {
      tokens.set(name, value.trim());
    }
  }
  return tokens;
}

const ROOT = readBlock(":root");
const THEMES: Readonly<Record<"light" | "dark", Tokens>> = {
  light: ROOT,
  dark: new Map([...ROOT, ...readBlock(".dark")]),
};

function resolve(tokens: Tokens, name: string): string {
  const value = tokens.get(name);
  if (value === undefined) {
    throw new Error(`Unknown token --${name}`);
  }
  const reference = /^var\(--([\w-]+)\)$/.exec(value);
  return reference?.[1] === undefined ? value : resolve(tokens, reference[1]);
}

function luminance(tokens: Tokens, name: string): number {
  const [h = 0, s = 0, l = 0] = resolve(tokens, name)
    .replaceAll("%", "")
    .split(/\s+/)
    .map(Number);
  // HSL to sRGB (CSS Color 4), then relative luminance (WCAG 2.2).
  const sat = s / 100;
  const light = l / 100;
  const channel = (n: number): number => {
    const k = (n + h / 30) % 12;
    const a = sat * Math.min(light, 1 - light);
    const value = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}

function contrast(tokens: Tokens, a: string, b: string): number {
  const [high, low] = [luminance(tokens, a), luminance(tokens, b)].sort(
    (x, y) => y - x
  );
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

const TEXT_PAIRS = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["accent-foreground", "accent"],
  ["primary", "background"],
  ["primary", "card"],
] as const;

// The ring sits on a `ring-offset-background` gap around the component, so it
// meets the surfaces the component is placed on, never its own fill. That is
// why the offset is required: the ring is about 1.6:1 on `primary`.
const RING_SURFACES = ["background", "card", "muted", "secondary"] as const;

describe.each(Object.entries(THEMES))("%s theme", (_theme, tokens) => {
  it.each(TEXT_PAIRS)("%s on %s reaches 4.5:1", (text, surface) => {
    expect(contrast(tokens, text, surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(RING_SURFACES)("the focus ring reaches 3:1 on %s", (surface) => {
    expect(contrast(tokens, "ring", surface)).toBeGreaterThanOrEqual(3);
  });
});

describe("contrast", () => {
  it("matches the WCAG reference value for black on white", () => {
    const tokens = new Map([
      ["white", "0 0% 100%"],
      ["black", "0 0% 0%"],
    ]);

    expect(contrast(tokens, "black", "white")).toBeCloseTo(21, 5);
  });

  it("rejects an unknown token", () => {
    expect(() => contrast(new Map(), "a", "b")).toThrow("Unknown token --a");
  });
});
