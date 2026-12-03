// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { getCopyrightYear } from "@/lib/copyright-year";

describe("getCopyrightYear", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the current year", async () => {
    vi.useFakeTimers({ now: new Date("2027-03-01T12:00:00Z") });

    await expect(getCopyrightYear()).resolves.toBe(2027);
  });
});
