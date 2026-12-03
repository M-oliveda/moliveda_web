# 0001. Keep all text and personal content in next-intl message files

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phases 3 and 5)
- Source: `MASTERPLAN.md` D26, 4.4, non-goals

## Context

The site is a personal portfolio in four languages (D3). Its content changes rarely and only through the owner. A database or CMS would add hosting, cost, credentials and a failure mode for a few kilobytes of text.

## Decision

Every user-facing string, UI text and personal content alike, lives in `messages/{locale}/`, split into namespaces and merged by `src/i18n/messages.ts`. Personal content sits in `messages/{locale}/content/`, is validated by `src/i18n/content-schema.ts` and is read only through `src/i18n/content.ts`. Client Components receive only the `UI` namespace; content renders on the server.

## Consequences

- No database, CMS or content API: pages prerender, and Cloudflare can cache them.
- A content change is a code change: reviewed, tested (parity and schema tests) and deployed like any other.
- Personal content is All Rights Reserved and declared in `REUSE.toml`, separate from the AGPL code.
- Features that need stored state (a newsletter, a blog) need their own design; see `MASTERPLAN.md` "Later versions".
