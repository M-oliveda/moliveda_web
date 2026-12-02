# 0006. Keep every secret in GitHub Environments

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phase 2)
- Source: `MASTERPLAN.md` D13, D28, V2

## Context

The team charter asks for a secrets manager in production. This is a single-owner project with four secrets, and Google Secret Manager adds cost, IAM and another place to rotate.

## Decision

Every runtime secret, production included, lives in the matching GitHub Environment (`develop`, `preview`, `staging`, `production`). The deploy renders them into a `0600` Cloud Run manifest, applies it with `gcloud run services replace` and deletes it; they never reach a command line or a log.

## Consequences

- One place to manage secrets; branch policies and the production reviewer gate who can deploy them.
- Anyone who can view the Cloud Run service can read its environment, production included (README "Known gaps").
- Revisit if more people get access to the GCP projects.
