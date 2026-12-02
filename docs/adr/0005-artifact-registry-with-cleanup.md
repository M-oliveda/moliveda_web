# 0005. Store images in Artifact Registry with cleanup policies

- Status: accepted
- Date: 2026-12-02 (recorded; decided 2026-11-26)
- Source: `MASTERPLAN.md` D20, A17, 10.4

## Context

Images were first planned for Docker Hub. Cloud Run pulls from Artifact Registry in the same region for free and without external rate limits, but storage beyond the free tier costs money and grows with every deploy.

## Decision

One standard Docker repository, `moliveda-web`, per environment project in `us-central1`, created by `infra/gcp/bootstrap.sh`. Versioned cleanup policies (`infra/gcp/cleanup/`) keep the newest image outside production and the two newest in production. `check.sh` reports drift in the policies.

## Consequences

- Storage stays at a few hundred MB.
- An old build cannot be pulled again; rebuild it from its commit. Rollback still works, because Cloud Run imported each revision's image at deploy time.
- Policies change only by editing the file and bumping the version in its name.
