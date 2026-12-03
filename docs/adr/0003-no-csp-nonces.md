# 0003. Keep pages static: no CSP nonces

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phase 6)
- Source: `MASTERPLAN.md` Phase 6 decisions, 4.8

## Context

A nonce-based Content Security Policy would remove `'unsafe-inline'` from `script-src`. Next.js can only add nonces when it renders each request, which disables static pages and Partial Prerendering and makes every page uncacheable at Cloudflare.

## Decision

No nonces. `'unsafe-inline'` stays in `script-src` and `style-src`; every other directive is strict (`src/lib/security-headers.ts`). The CSP is enforced in production and report-only elsewhere, and violations go to `/api/v1/csp-report`.

## Consequences

- Pages stay prerendered and cacheable; the site stays fast and cheap.
- Inline script injection is not blocked by the CSP. The site renders no user input into pages, and `e2e/security.spec.ts` fails on any CSP violation.
- Listed in README "Known gaps". Revisit if the site ever renders untrusted input.
