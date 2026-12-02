import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ANALYTICS_BEACON_SRC,
  CloudflareAnalytics,
  getBeaconToken,
} from "@/components/layout/cloudflare-analytics";

const TOKEN = "0123456789abcdef0123456789abcdef";

describe("getBeaconToken", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts a Cloudflare site token", () => {
    expect(getBeaconToken(TOKEN)).toBe(TOKEN);
  });

  it.each([undefined, "", "too-short", "a".repeat(65), `${TOKEN}"}`])(
    "turns analytics off for %s",
    (value) => {
      expect(getBeaconToken(value)).toBeUndefined();
    }
  );

  it("reads NEXT_PUBLIC_CF_BEACON_TOKEN by default", () => {
    vi.stubEnv("NEXT_PUBLIC_CF_BEACON_TOKEN", TOKEN);

    expect(getBeaconToken()).toBe(TOKEN);
  });
});

describe("CloudflareAnalytics", () => {
  it("renders the beacon with its token", () => {
    const { container } = render(<CloudflareAnalytics token={TOKEN} />);

    const script = container.querySelector("script");
    expect(script?.getAttribute("src")).toBe(ANALYTICS_BEACON_SRC);
    expect(script?.getAttribute("type")).toBe("module");
    expect(JSON.parse(script?.dataset.cfBeacon ?? "")).toEqual({
      token: TOKEN,
    });
  });

  it("renders nothing without a token", () => {
    const { container } = render(<CloudflareAnalytics token={undefined} />);

    expect(container).toBeEmptyDOMElement();
  });
});
