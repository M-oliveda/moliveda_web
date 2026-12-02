import "server-only";

import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  TraceIdRatioBasedSampler,
} from "@opentelemetry/sdk-trace-base";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { GoogleAuth } from "google-auth-library";

import type { IEnv } from "@/lib/env";
import { SERVICE_NAME } from "@/lib/logger";

import type { SpanExporter } from "@opentelemetry/sdk-trace-base";

/**
 * OpenTelemetry traces to Cloud Trace (MASTERPLAN 4.10, Phase 6). Next.js
 * creates spans for every request once a tracer provider is registered
 * (Next.js "OpenTelemetry" guide, manual configuration). Spans go to Google's
 * OTLP endpoint, which replaces the deprecated Cloud Trace exporter
 * (opentelemetry-operations-js MIGRATION.md), with Application Default
 * Credentials from the Cloud Run service account.
 */

/** Google Cloud's OTLP traces endpoint. */
export const OTLP_TRACES_URL = "https://telemetry.googleapis.com/v1/traces";

/** Share of new traces kept (owner decision: about 10%, within free tier). */
export const TRACE_SAMPLE_RATIO = 0.1;

/** Traces leave the process only from a deployed service with a project. */
export function isTracingEnabled(
  env: Pick<IEnv, "APP_ENV" | "GCP_PROJECT_ID">
): env is Pick<IEnv, "APP_ENV"> & { GCP_PROJECT_ID: string } {
  return env.APP_ENV !== "local" && env.GCP_PROJECT_ID !== undefined;
}

/** HTTP headers with a fresh OAuth token for each export (tokens last 1 h). */
export type AuthHeaders = () => Promise<Record<string, string>>;

/** Headers from Application Default Credentials. */
export function googleAuthHeaders(
  auth: Pick<GoogleAuth, "getClient"> = new GoogleAuth({
    scopes: "https://www.googleapis.com/auth/cloud-platform",
  })
): AuthHeaders {
  return async () => {
    const client = await auth.getClient();
    const headers = await client.getRequestHeaders();
    return Object.fromEntries(headers.entries());
  };
}

/** The OTLP exporter for Google's endpoint. */
export function createTraceExporter(headers: AuthHeaders): SpanExporter {
  return new OTLPTraceExporter({ url: OTLP_TRACES_URL, headers });
}

/**
 * A provider that keeps 10% of new traces (and follows the caller's decision
 * for propagated ones) and sends them in batches.
 */
export function createTracerProvider(
  env: Pick<IEnv, "APP_ENV"> & { GCP_PROJECT_ID: string },
  exporter: SpanExporter
): NodeTracerProvider {
  return new NodeTracerProvider({
    resource: resourceFromAttributes({
      "service.name": SERVICE_NAME,
      "deployment.environment.name": env.APP_ENV,
      // Google's endpoint reads the project from the resource.
      "gcp.project_id": env.GCP_PROJECT_ID,
    }),
    sampler: new ParentBasedSampler({
      root: new TraceIdRatioBasedSampler(TRACE_SAMPLE_RATIO),
    }),
    spanProcessors: [new BatchSpanProcessor(exporter)],
  });
}

/** Registers the provider; returns `undefined` when tracing is off. */
export function startTracing(
  env: Pick<IEnv, "APP_ENV" | "GCP_PROJECT_ID">,
  exporter: (headers: AuthHeaders) => SpanExporter = createTraceExporter
): NodeTracerProvider | undefined {
  if (!isTracingEnabled(env)) {
    return undefined;
  }
  const provider = createTracerProvider(env, exporter(googleAuthHeaders()));
  provider.register();
  return provider;
}
