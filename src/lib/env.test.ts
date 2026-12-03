// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_CONTACT_FROM_EMAIL,
  EnvValidationError,
  LOG_LEVELS,
  MIN_ORIGIN_SECRET_BYTES,
  parseEnv,
  TURNSTILE_TEST_SECRET,
} from "@/lib/env";

const CURRENT_SECRET = "c".repeat(MIN_ORIGIN_SECRET_BYTES);
const PREVIOUS_SECRET = "p".repeat(MIN_ORIGIN_SECRET_BYTES);

// The contact keys a deployed service needs with the default Resend driver.
const CONTACT = {
  TURNSTILE_SECRET_KEY: "turnstile-secret",
  RESEND_API_KEY: "re_test",
  CONTACT_TO_EMAIL: "owner@example.com",
} as const;

const CONTACT_DEFAULTS = {
  SITE_URL: undefined,
  CONTACT_FROM_EMAIL: DEFAULT_CONTACT_FROM_EMAIL,
  RATE_LIMIT_MAX_REQUESTS: 5,
  RATE_LIMIT_WINDOW_SECONDS: 600,
} as const;

function captureError(run: () => unknown): EnvValidationError {
  try {
    run();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return error;
    }
    throw error;
  }
  throw new Error("expected an EnvValidationError");
}

describe("parseEnv", () => {
  it("runs locally with the fake email driver and Turnstile's test secret", () => {
    expect(parseEnv({ APP_ENV: "local" })).toStrictEqual({
      APP_ENV: "local",
      ORIGIN_VERIFY_SECRETS: [],
      LOG_LEVEL: "info",
      GCP_PROJECT_ID: undefined,
      ...CONTACT_DEFAULTS,
      EMAIL_DRIVER: "fake",
      RESEND_API_KEY: undefined,
      CONTACT_TO_EMAIL: undefined,
      TURNSTILE_SECRET_KEY: TURNSTILE_TEST_SECRET,
    });
  });

  it.each(["development", "preview", "staging"] as const)(
    "accepts APP_ENV=%s without origin secrets",
    (appEnv) => {
      expect(parseEnv({ APP_ENV: appEnv, ...CONTACT })).toStrictEqual({
        APP_ENV: appEnv,
        ORIGIN_VERIFY_SECRETS: [],
        LOG_LEVEL: "info",
        GCP_PROJECT_ID: undefined,
        ...CONTACT_DEFAULTS,
        ...CONTACT,
        EMAIL_DRIVER: "resend",
      });
    }
  );

  it("needs no Resend keys with the fake driver outside local", () => {
    const env = parseEnv({
      APP_ENV: "development",
      EMAIL_DRIVER: "fake",
      TURNSTILE_SECRET_KEY: "turnstile-secret",
    });

    expect(env.EMAIL_DRIVER).toBe("fake");
    expect(env.RESEND_API_KEY).toBeUndefined();
  });

  it("requires the Turnstile secret outside local and the Resend keys with Resend", () => {
    expect(
      captureError(() => parseEnv({ APP_ENV: "staging" })).keys
    ).toStrictEqual([
      "CONTACT_TO_EMAIL",
      "RESEND_API_KEY",
      "TURNSTILE_SECRET_KEY",
    ]);
    expect(
      captureError(() => parseEnv({ APP_ENV: "local", EMAIL_DRIVER: "resend" }))
        .keys
    ).toStrictEqual(["CONTACT_TO_EMAIL", "RESEND_API_KEY"]);
  });

  it("reads the contact settings", () => {
    const env = parseEnv({
      APP_ENV: "local",
      NEXT_PUBLIC_SITE_URL: "https://moliveda.dev",
      CONTACT_FROM_EMAIL: "hello@moliveda.dev",
      RATE_LIMIT_MAX_REQUESTS: "3",
      RATE_LIMIT_WINDOW_SECONDS: "60",
    });

    expect(env.SITE_URL).toBe("https://moliveda.dev");
    expect(env.CONTACT_FROM_EMAIL).toBe("hello@moliveda.dev");
    expect(env.RATE_LIMIT_MAX_REQUESTS).toBe(3);
    expect(env.RATE_LIMIT_WINDOW_SECONDS).toBe(60);
  });

  it.each([
    ["NEXT_PUBLIC_SITE_URL", "ftp://moliveda.dev"],
    ["EMAIL_DRIVER", "smtp"],
    ["CONTACT_TO_EMAIL", "not-an-email"],
    ["RATE_LIMIT_MAX_REQUESTS", "0"],
    ["RATE_LIMIT_WINDOW_SECONDS", "1.5"],
  ])("rejects an invalid %s", (key, value) => {
    expect(
      captureError(() => parseEnv({ APP_ENV: "local", [key]: value })).keys
    ).toStrictEqual([key]);
  });

  it("ignores origin secrets outside production", () => {
    const env = parseEnv({
      APP_ENV: "staging",
      ORIGIN_VERIFY_SECRET: CURRENT_SECRET,
      ...CONTACT,
    });

    expect(env.ORIGIN_VERIFY_SECRETS).toStrictEqual([]);
  });

  it("accepts production with the current secret", () => {
    const env = parseEnv({
      APP_ENV: "production",
      ORIGIN_VERIFY_SECRET: CURRENT_SECRET,
      ...CONTACT,
    });

    expect(env).toStrictEqual({
      APP_ENV: "production",
      ORIGIN_VERIFY_SECRETS: [CURRENT_SECRET],
      LOG_LEVEL: "info",
      GCP_PROJECT_ID: undefined,
      ...CONTACT_DEFAULTS,
      ...CONTACT,
      EMAIL_DRIVER: "resend",
    });
  });

  it("accepts the previous secret while rotating, current first", () => {
    const env = parseEnv({
      APP_ENV: "production",
      ORIGIN_VERIFY_SECRET: CURRENT_SECRET,
      ORIGIN_VERIFY_SECRET_PREVIOUS: PREVIOUS_SECRET,
      ...CONTACT,
    });

    expect(env.ORIGIN_VERIFY_SECRETS).toStrictEqual([
      CURRENT_SECRET,
      PREVIOUS_SECRET,
    ]);
  });

  it("treats an empty previous secret as unset", () => {
    const env = parseEnv({
      APP_ENV: "production",
      ORIGIN_VERIFY_SECRET: CURRENT_SECRET,
      ORIGIN_VERIFY_SECRET_PREVIOUS: "",
      ...CONTACT,
    });

    expect(env.ORIGIN_VERIFY_SECRETS).toStrictEqual([CURRENT_SECRET]);
  });

  it.each([
    ["missing", {}],
    ["empty", { APP_ENV: "" }],
    ["unknown", { APP_ENV: "qa" }],
  ])("rejects a %s APP_ENV", (_label, source) => {
    expect(captureError(() => parseEnv(source)).keys).toStrictEqual([
      "APP_ENV",
    ]);
  });

  it.each([
    ["missing", {}],
    ["empty", { ORIGIN_VERIFY_SECRET: "" }],
  ])("rejects production with a %s origin secret", (_label, extra) => {
    const error = captureError(() =>
      parseEnv({ APP_ENV: "production", ...CONTACT, ...extra })
    );

    expect(error.keys).toStrictEqual(["ORIGIN_VERIFY_SECRET"]);
  });

  it("rejects secrets shorter than the minimum", () => {
    const short = "s".repeat(MIN_ORIGIN_SECRET_BYTES - 1);
    const error = captureError(() =>
      parseEnv({
        APP_ENV: "production",
        ORIGIN_VERIFY_SECRET: short,
        ORIGIN_VERIFY_SECRET_PREVIOUS: short,
        ...CONTACT,
      })
    );

    expect(error.keys).toStrictEqual([
      "ORIGIN_VERIFY_SECRET",
      "ORIGIN_VERIFY_SECRET_PREVIOUS",
    ]);
  });

  it.each(LOG_LEVELS)("accepts LOG_LEVEL=%s", (level) => {
    expect(parseEnv({ APP_ENV: "local", LOG_LEVEL: level }).LOG_LEVEL).toBe(
      level
    );
  });

  it("defaults an empty LOG_LEVEL to info", () => {
    expect(parseEnv({ APP_ENV: "local", LOG_LEVEL: "" }).LOG_LEVEL).toBe(
      "info"
    );
  });

  it("rejects an unknown LOG_LEVEL", () => {
    const error = captureError(() =>
      parseEnv({ APP_ENV: "local", LOG_LEVEL: "verbose" })
    );

    expect(error.keys).toStrictEqual(["LOG_LEVEL"]);
  });

  it("accepts a valid GCP_PROJECT_ID", () => {
    const env = parseEnv({
      APP_ENV: "development",
      GCP_PROJECT_ID: "moliveda-gcloudprojects-dev",
      ...CONTACT,
    });

    expect(env.GCP_PROJECT_ID).toBe("moliveda-gcloudprojects-dev");
  });

  it("treats an empty GCP_PROJECT_ID as unset", () => {
    expect(
      parseEnv({ APP_ENV: "local", GCP_PROJECT_ID: "" }).GCP_PROJECT_ID
    ).toBeUndefined();
  });

  it.each(["Upper-Case", "short", "ends-with-hyphen-", "9starts-with-digit"])(
    "rejects GCP_PROJECT_ID=%s",
    (value) => {
      const error = captureError(() =>
        parseEnv({ APP_ENV: "local", GCP_PROJECT_ID: value })
      );

      expect(error.keys).toStrictEqual(["GCP_PROJECT_ID"]);
    }
  );

  it("names the failing keys without leaking values", () => {
    const short = "leaky-value";
    const error = captureError(() =>
      parseEnv({
        APP_ENV: "production",
        ORIGIN_VERIFY_SECRET: short,
        ...CONTACT,
      })
    );

    expect(error.name).toBe("EnvValidationError");
    expect(error.message).toBe(
      "Invalid environment variables: ORIGIN_VERIFY_SECRET"
    );
    expect(error.message).not.toContain(short);
  });
});

describe("getEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("reads process.env once and caches the result", async () => {
    vi.stubEnv("APP_ENV", "development");
    vi.stubEnv("EMAIL_DRIVER", "fake");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "turnstile-secret");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://moliveda.dev");
    const { getEnv } = await import("@/lib/env");

    const first = getEnv();
    vi.stubEnv("APP_ENV", "staging");

    expect(first.APP_ENV).toBe("development");
    expect(first.SITE_URL).toBe("https://moliveda.dev");
    expect(getEnv()).toBe(first);
  });

  it("throws EnvValidationError when process.env is invalid", async () => {
    vi.stubEnv("APP_ENV", "");
    const { getEnv, EnvValidationError: FreshError } =
      await import("@/lib/env");

    expect(() => getEnv()).toThrow(FreshError);
  });
});
