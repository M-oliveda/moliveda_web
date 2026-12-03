import { describe, expect, it } from "vitest";

import { FixedWindowRateLimiter } from "@/lib/rate-limit";

describe("FixedWindowRateLimiter", () => {
  it("allows the maximum per window, then says when to retry", () => {
    let now = 0;
    const limiter = new FixedWindowRateLimiter({
      max: 2,
      windowMs: 10_000,
      now: () => now,
    });

    expect(limiter.hit("a").allowed).toBe(true);
    expect(limiter.hit("a").allowed).toBe(true);
    now = 2_500;
    expect(limiter.hit("a")).toEqual({ allowed: false, retryAfterSeconds: 8 });
    expect(limiter.hit("b").allowed).toBe(true);

    now = 10_000;
    expect(limiter.hit("a")).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("drops expired windows once it tracks many keys", () => {
    let now = 0;
    const limiter = new FixedWindowRateLimiter({
      max: 1,
      windowMs: 1_000,
      now: () => now,
      maxKeys: 2,
    });
    limiter.hit("a");
    now = 500;
    limiter.hit("b");
    expect(limiter.size).toBe(2);

    now = 1_000;
    limiter.hit("c");

    // "a" expired and was dropped; "b" is still in its window.
    expect(limiter.size).toBe(2);
  });

  it("uses the clock by default", () => {
    const limiter = new FixedWindowRateLimiter({ max: 1, windowMs: 60_000 });
    limiter.hit("a");

    const blocked = limiter.hit("a");

    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
