import { renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import {
  ContentError,
  isoMonthToDate,
  parseContent,
  useEducation,
  useExperience,
  useProfile,
  useSkills,
} from "@/i18n/content";
import { PROFILE_SCHEMA } from "@/i18n/content-schema";
import { loadMessages } from "@/i18n/messages";
import type { IMessages } from "@/i18n/messages";

import type { ReactNode } from "react";

function wrapperFor(messages: Partial<IMessages>) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider
        locale="en"
        messages={messages}
      >
        {children}
      </NextIntlClientProvider>
    );
  };
}

describe("parseContent", () => {
  it("returns the validated value", () => {
    const value = { summary: "Text", primaryTrack: "Track", keySkills: {} };

    expect(parseContent(PROFILE_SCHEMA, value, "Profile")).toStrictEqual(value);
  });

  it("lists every failing path without the values", () => {
    const parse = (): unknown =>
      parseContent(
        PROFILE_SCHEMA,
        { summary: " ", keySkills: { "1st": "x" } },
        "Profile"
      );

    expect(parse).toThrow(ContentError);
    expect(parse).toThrow(
      "Invalid content in Profile: summary, primaryTrack, keySkills.1st"
    );
  });

  it("names the root when the namespace is missing", () => {
    try {
      parseContent(PROFILE_SCHEMA, undefined, "Profile");
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ContentError);
      expect((error as ContentError).namespace).toBe("Profile");
      expect((error as ContentError).paths).toStrictEqual(["(root)"]);
    }
  });
});

describe("content hooks", () => {
  it("read and validate each namespace of the current locale", async () => {
    const wrapper = wrapperFor(await loadMessages("es"));

    expect(
      renderHook(() => useProfile(), { wrapper }).result.current.primaryTrack
    ).toBe("Ingeniería Full Stack");
    expect(
      renderHook(() => useExperience(), { wrapper }).result.current.entries
        .freelance?.end
    ).toBe("present");
    expect(
      renderHook(() => useEducation(), { wrapper }).result.current.studies
        .french?.level
    ).toBe("beginner");
    expect(
      renderHook(() => useSkills(), { wrapper }).result.current.spoken.items
        .spanish?.level
    ).toBe("native");
  });

  it("throw when a namespace is not available, as in a Client Component", async () => {
    const { UI } = await loadMessages("en");
    const wrapper = wrapperFor({ UI });

    expect(() => renderHook(() => useProfile(), { wrapper })).toThrow(
      ContentError
    );
  });
});

describe("isoMonthToDate", () => {
  it("returns the first day of the month in UTC", () => {
    expect(isoMonthToDate("2024-11").toISOString()).toBe(
      "2024-11-01T00:00:00.000Z"
    );
  });

  it("rejects anything else", () => {
    expect(() => isoMonthToDate("2024")).toThrow(RangeError);
  });
});
