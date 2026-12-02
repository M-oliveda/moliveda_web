# 0009. Deploy Cloud Run services from a rendered manifest

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phase 2)
- Source: `MASTERPLAN.md` D36, D25, 10.2

## Context

Development, preview and staging run two containers per service: the NGINX basic-auth gate and the app (D25). The gate must start after the app passes a startup probe, and `gcloud run deploy` flags cannot set probes for multi-container services. Passing secrets as flags would also expose them in process lists and logs.

## Decision

`scripts/deploy/deploy-plan.ts` computes names, tags and settings; `scripts/deploy/render-service.ts` renders the full service manifest (containers, probes, start order, environment, secrets) into a `0600` file; the workflow applies it with `gcloud run services replace` and deletes it. Production deploys a no-traffic candidate, smoke-tests it, then moves traffic.

## Consequences

- Every service setting is code, tested in Vitest, and the workflow YAML stays thin.
- Settings changes go through `deploy-plan.ts`, not workflow inputs.
- The manifest format follows the Knative Serving API that Cloud Run accepts; check it when Cloud Run adds fields.
