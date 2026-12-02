# 0002. Serve production from Cloud Run behind Cloudflare, with an origin secret

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phases 2 and 7)
- Source: `MASTERPLAN.md` D10, D22, D34, A8, A15, 10.6

## Context

Production must be cheap, fast worldwide and protected against abuse of the contact form. An external Application Load Balancer gives Cloud Run a custom domain but costs a fixed monthly fee. Cloud Run domain mapping is free but a Preview feature, and requests to Google's front end could bypass any edge protection.

## Decision

`moliveda.dev` reaches the production service through a Cloud Run domain mapping, with DNS, CDN, WAF, rate limiting and redirects on Cloudflare's free plan (proxied records). A Cloudflare Transform Rule adds `X-Origin-Verify` to every request; in production the app answers `403` to requests without the matching secret (`src/lib/origin-guard.ts`), except `/health` and `/ready`. Only verified requests trust `CF-Connecting-IP`.

## Consequences

- No load balancer cost; Cloudflare's cache serves most page views.
- Domain mapping is a Preview feature. The Google-managed certificate must renew while proxied, so "Always Use HTTPS" stays off and a weekly job checks the origin certificate (`scripts/deploy/origin-certificate.ts`, `docs/runbooks/domain-and-cloudflare.md`).
- The origin secret must be rotated in two places in order (`docs/runbooks/secret-rotation.md`).
- Fallback if domain mapping fails us: an external Application Load Balancer.
