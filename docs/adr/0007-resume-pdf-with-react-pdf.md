# 0007. Render the resume PDFs with react-pdf at build time

- Status: accepted (replaces assumption A5)
- Date: 2026-12-02 (recorded; decided in Phase 5)
- Source: `MASTERPLAN.md` A5, Phase 5 decisions, 4.6

## Context

A5 planned a print route rendered to PDF by Playwright in a separate CI job before the Docker build, because Playwright's browsers do not run on Alpine. That adds a job, an artifact hand-off and a browser to the pipeline.

## Decision

`GET /api/v1/resume/{locale}` renders the PDF with `@react-pdf/renderer` from `src/i18n/content.ts`, prerendered at build time for each locale. Static Space Grotesk files come from `@fontsource/space-grotesk`, because react-pdf cannot use variable fonts.

## Consequences

- The PDFs come from the same content as the pages and need no extra CI job.
- Every locale has its own PDF, so the English fallback of 4.6 is not needed.
- react-pdf does not produce tagged (accessible) PDFs; the HTML pages carry the same content accessibly (README "Known gaps").
