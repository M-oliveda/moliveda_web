import { describe, expect, it, vi } from "vitest";

// next/font calls are compiled by Next.js; the test replaces that boundary and
// checks the options the build receives.
const { spaceGroteskLoader } = vi.hoisted(() => ({
  spaceGroteskLoader: vi.fn(() => ({
    className: "space-grotesk",
    variable: "space-grotesk-variable",
    style: { fontFamily: "Space Grotesk" },
  })),
}));

vi.mock("next/font/google", () => ({ Space_Grotesk: spaceGroteskLoader }));

describe("spaceGrotesk", () => {
  it("exposes Space Grotesk as the --font-sans variable", async () => {
    const { spaceGrotesk } = await import("@/app/fonts");

    expect(spaceGrotesk.variable).toBe("space-grotesk-variable");
    expect(spaceGroteskLoader).toHaveBeenCalledWith({
      variable: "--font-sans",
      subsets: ["latin", "latin-ext"],
      display: "swap",
    });
  });
});
