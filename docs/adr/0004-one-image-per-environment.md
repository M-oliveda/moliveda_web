# 0004. Build one image per environment

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phase 2)
- Source: `MASTERPLAN.md` 4.7, 10.2

## Context

Next.js inlines `NEXT_PUBLIC_*` values (site URL, Turnstile site key, analytics token) at build time. Promoting one image digest from staging to production would need those values to be read at runtime instead.

## Decision

CI builds one image per environment from the same commit, lockfile and base image digests, passing the public values as build arguments. Server secrets are never build arguments; they are injected at runtime (`scripts/deploy/render-service.ts`).

## Consequences

- Simple builds that follow the Next.js model.
- The production image is not the exact image verified on staging (README "Known gaps"). Provenance attestations and pinned digests limit the difference.
- Upgrade path: read public values at runtime and promote a single digest.
