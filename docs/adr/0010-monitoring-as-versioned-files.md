# 0010. Define production monitoring as versioned files applied by the owner

- Status: accepted
- Date: 2026-12-02
- Source: `MASTERPLAN.md` 4.10, Phase 7 decisions

## Context

Production needs uptime checks, SLOs, alerts and a dashboard. Terraform is a non-goal, CI must not hold credentials that change monitoring, and console-only setup cannot be reviewed or checked for drift.

## Decision

The definitions live in `infra/gcp/monitoring/` as JSON, versioned in their display names like the cleanup policies. `infra/gcp/monitoring.sh`, run by the owner, creates what is missing and deletes older versions it owns; `infra/gcp/check.sh prod` reports drift. `gcloud` has no SLO commands, so services and SLOs use the Monitoring API through `curl`. The alert email is passed at run time and never stored. Because Cloudflare hides the origin certificate from uptime checks, a weekly job checks it over TLS directly (`scripts/deploy/origin-certificate.ts`).

## Consequences

- Monitoring is reviewed like code and checked before each release.
- Changing a definition means bumping its version; old SLOs are removed by hand.
- The SLOs count all requests that reach Cloud Run (no path label), not only pages and `/ready`.
