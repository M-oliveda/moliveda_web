# Translation review

Native-speaker review status of the text in `messages/{locale}/` (MASTERPLAN 4.4). English is the source. Every other locale needs a native review before launch (Phase 7). French is written for a beginner-level reader and always needs review.

| Locale | Files                                        | Status                              | Reviewer | Date |
| ------ | -------------------------------------------- | ----------------------------------- | -------- | ---- |
| `en`   | `ui.json`, `metadata.json`, `content/*.json` | Source text                         | Owner    | —    |
| `es`   | `ui.json`, `metadata.json`, `content/*.json` | Pending native review               | —        | —    |
| `pt`   | `ui.json`, `metadata.json`, `content/*.json` | Pending native review               | —        | —    |
| `fr`   | `ui.json`, `metadata.json`, `content/*.json` | **Pending native review (flagged)** | —        | —    |

When a file is added or its text changes, set its locale back to "Pending native review".

Phase 4 (2026-11-30) added the shell, page, placeholder and error text to `ui.json` (`profile`, `footer`, `pages`, `placeholder`, `error` and `theme.toggle`). The `es`, `pt` and `fr` versions are still pending review; the French text is flagged. On 2026-12-01 `profile.photoAlt` (the photo's alt text) was added in all four locales and is pending the same review.

Phase 5 (2026-12-01) added the personal content in `content/` (`profile.json`, `experience.json`, `education.json` and `skills.json`, drafted from the owner's resume and MASTERPLAN Appendix B) and the `levels`, `dates`, `profile.primaryTrack` and page keys to `ui.json`. The English text needs the owner's approval, in particular the call-to-action sentence in `content/skills.json` (`contact.description`). The `es`, `pt` and `fr` versions are pending review; the French text is flagged.
