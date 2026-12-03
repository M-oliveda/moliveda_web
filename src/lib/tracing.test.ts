// @vitest-environment node
import { trace } from "@opentelemetry/api";
import { InMemorySpanExporter } from "@opentelemetry/sdk-trace-base";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createTraceExporter,
  createTracerProvider,
  googleAuthHeaders,
  isTracingEnabled,
  OTLP_TRACES_URL,
  startTracing,
} from "@/lib/tracing";

const STAGING = {
  APP_ENV: "staging",
  GCP_PROJECT_ID: "moliveda-gcloudprojects-stg",
} as const;

afterEach(() => {
  trace.disable();
});

describe("isTracingEnabled", () => {
  it("needs a deployed environment and a project", () => {
    expect(isTracingEnabled(STAGING)).toBe(true);
    expect(isTracingEnabled({ ...STAGING, APP_ENV: "local" })).toBe(false);
    expect(isTracingEnabled({ ...STAGING, GCP_PROJECT_ID: undefined })).toBe(
      false
    );
  });
});

describe("googleAuthHeaders", () => {
  it("asks Application Default Credentials for fresh headers", async () => {
    const getRequestHeaders = vi.fn(() =>
      Promise.resolve(new Headers({ authorization: "Bearer token" }))
    );
    const auth = {
      getClient: vi.fn(() => Promise.resolve({ getRequestHeaders })),
    };

    const headers = googleAuthHeaders(
      auth as unknown as Parameters<typeof googleAuthHeaders>[0]
    );

    await expect(headers()).resolves.toEqual({
      authorization: "Bearer token",
    });
    await headers();
    expect(getRequestHeaders).toHaveBeenCalledTimes(2);
  });

  it("builds a default client", () => {
    expect(typeof googleAuthHeaders()).toBe("function");
  });
});

describe("createTracerProvider", () => {
  it("names the service and project and keeps a sampled span", async () => {
    const exporter = new InMemorySpanExporter();
    const provider = createTracerProvider(STAGING, exporter);
    const tracer = provider.getTracer("test");

    // A span under a sampled parent is always kept (parent-based sampler).
    const parent = trace.setSpanContext(
      (await import("@opentelemetry/api")).context.active(),
      {
        traceId: "0af7651916cd43dd8448eb211c80319c",
        spanId: "b7ad6b7169203331",
        traceFlags: 1,
      }
    );
    tracer.startSpan("request", undefined, parent).end();
    await provider.forceFlush();

    const [span] = exporter.getFinishedSpans();
    expect(span?.name).toBe("request");
    expect(span?.resource.attributes).toMatchObject({
      "service.name": "moliveda-web",
      "deployment.environment.name": "staging",
      "gcp.project_id": "moliveda-gcloudprojects-stg",
    });
    await provider.shutdown();
  });
});

describe("startTracing", () => {
  it("does nothing locally", () => {
    expect(
      startTracing({ APP_ENV: "local", GCP_PROJECT_ID: undefined })
    ).toBeUndefined();
  });

  it("registers a provider on deployed services", async () => {
    const exporter = new InMemorySpanExporter();
    const factory = vi.fn(() => exporter);

    const provider = startTracing(STAGING, factory);

    expect(provider).toBeDefined();
    expect(factory).toHaveBeenCalledWith(expect.any(Function));
    await provider?.shutdown();
  });

  it("exports to Google's OTLP endpoint", () => {
    const exporter = createTraceExporter(() => Promise.resolve({}));

    expect(JSON.stringify(exporter)).toContain(OTLP_TRACES_URL);
  });
});
