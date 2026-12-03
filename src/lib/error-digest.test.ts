// @vitest-environment node
import { describe, expect, it } from "vitest";

import { readErrorDigest } from "@/lib/error-digest";

describe("readErrorDigest", () => {
  it("returns the digest of a server error", () => {
    const error = Object.assign(new Error("hidden"), { digest: "abc123" });

    expect(readErrorDigest(error)).toBe("abc123");
  });

  it.each([
    ["a plain error", new Error("no digest")],
    ["an empty digest", Object.assign(new Error("x"), { digest: "" })],
    ["a non-string digest", Object.assign(new Error("x"), { digest: 42 })],
    ["a thrown string", "boom"],
    ["undefined", undefined],
  ])("ignores %s", (_case, error) => {
    expect(readErrorDigest(error)).toBeUndefined();
  });
});
