// @vitest-environment node
import { describe, expect, it } from "vitest";

import { parseContent } from "@/i18n/content";
import {
  EDUCATION_SCHEMA,
  EXPERIENCE_SCHEMA,
  PROFILE_SCHEMA,
  SKILLS_SCHEMA,
} from "@/i18n/content-schema";
import { loadMessages, pickClientMessages } from "@/i18n/messages";
import { LOCALES } from "@/i18n/routing";

// Parity (MASTERPLAN 4.4): every locale has exactly the English keys, no value
// is empty, and the content matches its schema.
function flatten(node: unknown, prefix = ""): Map<string, unknown> {
  const entries = new Map<string, unknown>();
  if (typeof node !== "object" || node === null) {
    entries.set(prefix, node);
    return entries;
  }
  for (const [key, value] of Object.entries(node)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    for (const [leaf, leafValue] of flatten(value, path)) {
      entries.set(leaf, leafValue);
    }
  }
  return entries;
}

// Values that are data, not text: they must be the same in every locale.
const STRUCTURED_LEAF = /\.(start|end|status|level|url|icon)$/;

function structuredValues(node: unknown): [string, unknown][] {
  return [...flatten(node).entries()].filter(([path]) =>
    STRUCTURED_LEAF.test(path)
  );
}

describe("loadMessages", () => {
  it("merges one namespace per file", async () => {
    const messages = await loadMessages("en");

    expect(Object.keys(messages)).toStrictEqual([
      "UI",
      "Metadata",
      "Privacy",
      "Profile",
      "Experience",
      "Education",
      "Skills",
    ]);
    expect(messages.Metadata.title).toBe("Mauricio Oliveda");
    expect(messages.Experience.entries.smartup.company).toBe("SmartUp");
  });

  it("loads the requested locale", async () => {
    const messages = await loadMessages("fr");

    expect(messages.UI.nav.about).toBe("À propos");
    expect(messages.Skills.spoken.items.french.name).toBe("Français");
  });

  describe.each(LOCALES)("%s", (locale) => {
    it("has exactly the English keys", async () => {
      const reference = flatten(await loadMessages("en"));
      const actual = flatten(await loadMessages(locale));

      expect([...actual.keys()].sort()).toStrictEqual(
        [...reference.keys()].sort()
      );
    });

    it("has only non-empty strings", async () => {
      const values = [...flatten(await loadMessages(locale)).entries()];

      const invalid = values.filter(
        ([, value]) => typeof value !== "string" || value.trim() === ""
      );

      expect(invalid).toStrictEqual([]);
    });

    it("has content that matches the schemas", async () => {
      const messages = await loadMessages(locale);

      expect(() => {
        parseContent(PROFILE_SCHEMA, messages.Profile, "Profile");
        parseContent(EXPERIENCE_SCHEMA, messages.Experience, "Experience");
        parseContent(EDUCATION_SCHEMA, messages.Education, "Education");
        parseContent(SKILLS_SCHEMA, messages.Skills, "Skills");
      }).not.toThrow();
    });

    it("has the same dates, levels, statuses and links as English", async () => {
      const reference = await loadMessages("en");
      const actual = await loadMessages(locale);

      for (const namespace of [
        "Profile",
        "Experience",
        "Education",
        "Skills",
      ] as const) {
        expect(structuredValues(actual[namespace])).toStrictEqual(
          structuredValues(reference[namespace])
        );
      }
    });
  });
});

describe("pickClientMessages", () => {
  it("keeps the UI strings and leaves the content on the server", async () => {
    const messages = await loadMessages("en");

    const picked = pickClientMessages(messages);

    expect(Object.keys(picked)).toStrictEqual(["UI"]);
    expect(picked.UI).toBe(messages.UI);
  });
});
