import "server-only";

import { z } from "@/lib/zod";

/**
 * Validated configuration (MASTERPLAN 4.7). Phase 2 added the keys the deploys
 * need (environment and origin guard), Phase 3 the logging keys, Phase 5 the
 * contact form keys.
 */
export const APP_ENVS = [
  "local",
  "development",
  "preview",
  "staging",
  "production",
] as const;

export type AppEnv = (typeof APP_ENVS)[number];

/** Pino levels the service accepts (README, "Environment variables"). */
export const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export const EMAIL_DRIVERS = ["resend", "fake"] as const;

export type EmailDriver = (typeof EMAIL_DRIVERS)[number];

/**
 * Cloudflare's documented Turnstile test secret that always passes
 * (developers.cloudflare.com/turnstile/troubleshooting/testing/). Used only
 * when `APP_ENV=local` leaves `TURNSTILE_SECRET_KEY` unset.
 */
export const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";

/** Sender of the contact email; its domain is verified in Resend (D8). */
export const DEFAULT_CONTACT_FROM_EMAIL = "contact@moliveda.dev";

/** Shortest accepted origin secret, in bytes (README, "Environment variables"). */
export const MIN_ORIGIN_SECRET_BYTES = 32;

export interface IEnv {
  readonly APP_ENV: AppEnv;
  /**
   * Accepted `X-Origin-Verify` values in production: the current secret, then
   * the previous one while rotating. Always empty outside production.
   */
  readonly ORIGIN_VERIFY_SECRETS: readonly string[];
  readonly LOG_LEVEL: LogLevel;
  /**
   * Google Cloud project that hosts the service. Builds the Cloud Logging trace
   * field (`projects/<id>/traces/<trace>`); without it the field is omitted.
   */
  readonly GCP_PROJECT_ID: string | undefined;
  /**
   * Public base URL (`NEXT_PUBLIC_SITE_URL`, inlined at build time). The
   * contact API accepts only this `Origin`; without it, only `local` accepts
   * loopback origins and every other environment refuses (fail closed).
   */
  readonly SITE_URL: string | undefined;
  /** `fake` by default locally, `resend` everywhere else (D24). */
  readonly EMAIL_DRIVER: EmailDriver;
  /** Set whenever `EMAIL_DRIVER` is `resend`. */
  readonly RESEND_API_KEY: string | undefined;
  readonly CONTACT_FROM_EMAIL: string;
  /** Set whenever `EMAIL_DRIVER` is `resend`. */
  readonly CONTACT_TO_EMAIL: string | undefined;
  readonly TURNSTILE_SECRET_KEY: string;
  /** Contact submissions per client IP per window, per instance. */
  readonly RATE_LIMIT_MAX_REQUESTS: number;
  readonly RATE_LIMIT_WINDOW_SECONDS: number;
}

/** Thrown when the environment is invalid. Lists key names only, never values. */
export class EnvValidationError extends Error {
  readonly keys: readonly string[];

  constructor(keys: readonly string[]) {
    super(`Invalid environment variables: ${keys.join(", ")}`);
    this.name = "EnvValidationError";
    this.keys = keys;
  }
}

// Empty strings count as unset.
function emptyAsUnset(value: unknown): unknown {
  return value === "" ? undefined : value;
}

const ORIGIN_SECRET = z
  .string()
  .refine((value) => Buffer.byteLength(value) >= MIN_ORIGIN_SECRET_BYTES);

// Google Cloud project id rules: 6 to 30 characters, lowercase letters, digits
// and hyphens, starting with a letter and not ending with a hyphen.
const GCP_PROJECT_ID = z.string().regex(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/);

const POSITIVE_INT = z.coerce.number().int().positive();

const ENV_SCHEMA = z
  .object({
    // Required everywhere: a deployed service must never fall back to local.
    APP_ENV: z.preprocess(emptyAsUnset, z.enum(APP_ENVS)),
    ORIGIN_VERIFY_SECRET: z.preprocess(emptyAsUnset, ORIGIN_SECRET.optional()),
    ORIGIN_VERIFY_SECRET_PREVIOUS: z.preprocess(
      emptyAsUnset,
      ORIGIN_SECRET.optional()
    ),
    LOG_LEVEL: z.preprocess(emptyAsUnset, z.enum(LOG_LEVELS).default("info")),
    GCP_PROJECT_ID: z.preprocess(emptyAsUnset, GCP_PROJECT_ID.optional()),
    NEXT_PUBLIC_SITE_URL: z.preprocess(
      emptyAsUnset,
      z.url({ protocol: /^https?$/ }).optional()
    ),
    EMAIL_DRIVER: z.preprocess(emptyAsUnset, z.enum(EMAIL_DRIVERS).optional()),
    RESEND_API_KEY: z.preprocess(emptyAsUnset, z.string().optional()),
    CONTACT_FROM_EMAIL: z.preprocess(
      emptyAsUnset,
      z.email().default(DEFAULT_CONTACT_FROM_EMAIL)
    ),
    CONTACT_TO_EMAIL: z.preprocess(emptyAsUnset, z.email().optional()),
    TURNSTILE_SECRET_KEY: z.preprocess(emptyAsUnset, z.string().optional()),
    RATE_LIMIT_MAX_REQUESTS: z.preprocess(
      emptyAsUnset,
      POSITIVE_INT.default(5)
    ),
    RATE_LIMIT_WINDOW_SECONDS: z.preprocess(
      emptyAsUnset,
      POSITIVE_INT.default(600)
    ),
  })
  .superRefine((env, context) => {
    function require(key: string, when: string): void {
      context.addIssue({ code: "custom", path: [key], message: when });
    }
    if (
      env.APP_ENV === "production" &&
      env.ORIGIN_VERIFY_SECRET === undefined
    ) {
      require("ORIGIN_VERIFY_SECRET", "required in production");
    }
    // Test keys are for local runs and CI only (D24): a deployed service
    // needs its own Turnstile secret.
    if (env.APP_ENV !== "local" && env.TURNSTILE_SECRET_KEY === undefined) {
      require("TURNSTILE_SECRET_KEY", "required outside local");
    }
    if (emailDriver(env.APP_ENV, env.EMAIL_DRIVER) === "resend") {
      if (env.RESEND_API_KEY === undefined) {
        require("RESEND_API_KEY", "required with EMAIL_DRIVER=resend");
      }
      if (env.CONTACT_TO_EMAIL === undefined) {
        require("CONTACT_TO_EMAIL", "required with EMAIL_DRIVER=resend");
      }
    }
  });

function emailDriver(
  appEnv: AppEnv,
  driver: EmailDriver | undefined
): EmailDriver {
  return driver ?? (appEnv === "local" ? "fake" : "resend");
}

/** Pure: validates `source` and returns the typed configuration. */
export function parseEnv(source: Readonly<Record<string, unknown>>): IEnv {
  const result = ENV_SCHEMA.safeParse(source);
  if (!result.success) {
    const keys = new Set(
      result.error.issues.map((issue) => String(issue.path[0]))
    );
    throw new EnvValidationError([...keys].sort());
  }

  const env = result.data;
  const secrets =
    env.APP_ENV === "production"
      ? [env.ORIGIN_VERIFY_SECRET, env.ORIGIN_VERIFY_SECRET_PREVIOUS].filter(
          (secret): secret is string => secret !== undefined
        )
      : [];

  return {
    APP_ENV: env.APP_ENV,
    ORIGIN_VERIFY_SECRETS: secrets,
    LOG_LEVEL: env.LOG_LEVEL,
    GCP_PROJECT_ID: env.GCP_PROJECT_ID,
    SITE_URL: env.NEXT_PUBLIC_SITE_URL,
    EMAIL_DRIVER: emailDriver(env.APP_ENV, env.EMAIL_DRIVER),
    RESEND_API_KEY: env.RESEND_API_KEY,
    CONTACT_FROM_EMAIL: env.CONTACT_FROM_EMAIL,
    CONTACT_TO_EMAIL: env.CONTACT_TO_EMAIL,
    TURNSTILE_SECRET_KEY: env.TURNSTILE_SECRET_KEY ?? TURNSTILE_TEST_SECRET,
    RATE_LIMIT_MAX_REQUESTS: env.RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_SECONDS: env.RATE_LIMIT_WINDOW_SECONDS,
  };
}

let cached: IEnv | undefined;

/** Reads `process.env` once and caches the result. Throws `EnvValidationError`. */
export function getEnv(): IEnv {
  // `NEXT_PUBLIC_*` values are inlined at build time and are not in the
  // runtime environment, so the site URL is read by name (MASTERPLAN 4.7).
  cached ??= parseEnv({
    ...process.env,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  return cached;
}
